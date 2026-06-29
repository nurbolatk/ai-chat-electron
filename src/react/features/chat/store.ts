import { create } from 'zustand'
import type {
  Chat,
  ChatEvent,
  ChatGenerationStatus,
  ChatMessage,
  ChatSnapshot,
} from '../../../shared/api/chat/types'
import { nanoid } from 'nanoid'

export type ChatViewMessage = Pick<ChatMessage, 'id' | 'role' | 'content'>

type ChatMessages = {
  byId: Record<string, ChatMessage>
  ids: string[]
}

type ChatActions = {
  start: (message: string) => Promise<string>
  upsertSnapshot: (snapshot: ChatSnapshot) => void
  applyEvent: (event: ChatEvent) => void
  sendMessage: (message: string, chatId: string) => Promise<void>
  resetNewChat: () => void
}

type ChatState = {
  chatsById: Record<string, Chat>
  messagesByChatId: Record<string, ChatMessages>
  newChat: {
    messages: ChatViewMessage[]
    status: ChatGenerationStatus
  }
  actions: ChatActions
}

const latestRecord = <T extends { updated: string }>(current: T, next: T) =>
  current.updated.localeCompare(next.updated) >= 0 ? current : next

const emptyMessages: ChatMessages = { byId: {}, ids: [] }
const optimisticMessagePrefix = 'optimistic:'

const createOptimisticId = () => `${optimisticMessagePrefix}${nanoid()}`

const isOptimisticMessage = (message: ChatMessage) =>
  message.id.startsWith(optimisticMessagePrefix)

const createOptimisticMessage = (
  content: string,
  chatId: string,
): ChatMessage => {
  const now = new Date().toISOString()
  return {
    id: createOptimisticId(),
    chatId,
    role: 'user',
    content,
    created: now,
    updated: now,
  }
}

const findMatchingOptimisticMessageId = (
  messages: ChatMessages,
  message: ChatMessage,
) => {
  if (message.role !== 'user' || isOptimisticMessage(message)) return undefined

  return messages.ids.find(id => {
    const current = messages.byId[id]
    return (
      current &&
        isOptimisticMessage(current) &&
        current.chatId === message.chatId &&
        current.role === message.role &&
        current.content === message.content
    )
  })
}

const compareMessages = (left: ChatMessage, right: ChatMessage) =>
  left.created.localeCompare(right.created) || left.id.localeCompare(right.id)

const insertMessageId = (
  ids: string[],
  byId: Record<string, ChatMessage>,
  messageId: string,
) => {
  const message = byId[messageId]
  if (!message || ids.includes(messageId)) return ids

  const lastMessage = byId[ids[ids.length - 1]]
  if (!lastMessage || compareMessages(lastMessage, message) <= 0) {
    return [...ids, messageId]
  }

  const index = ids.findIndex(id => compareMessages(message, byId[id]) < 0)
  return [
    ...ids.slice(0, index),
    messageId,
    ...ids.slice(index),
  ]
}

const mergeMessages = (
  current: ChatMessages = emptyMessages,
  messages: ChatMessage[],
) => {
  const next: ChatMessages = {
    byId: { ...current.byId },
    ids: [...current.ids],
  }

  messages.forEach(message => {
    const optimisticMessageId = findMatchingOptimisticMessageId(next, message)
    if (optimisticMessageId) {
      delete next.byId[optimisticMessageId]
      next.ids = next.ids.filter(id => id !== optimisticMessageId)
    }

    const currentMessage = next.byId[message.id]
    next.byId[message.id] = currentMessage
      ? latestRecord(currentMessage, message)
      : message
    next.ids = insertMessageId(next.ids, next.byId, message.id)
  })

  return next
}

const upsertChat = (
  chatsById: Record<string, Chat>,
  chat: Chat,
): Record<string, Chat> => ({
  ...chatsById,
  [chat.id]: chatsById[chat.id] ? latestRecord(chatsById[chat.id], chat) : chat,
})

const useChatStore = create<ChatState>((set, get) => ({
  chatsById: {},
  messagesByChatId: {},
  newChat: { messages: [], status: 'idle' },
  actions: {
    start: async (message: string) => {
      const optimisticId = createOptimisticId()
      set({
        newChat: {
          messages: [{ id: optimisticId, content: message, role: 'user' }],
          status: 'generating',
        },
      })

      try {
        const { chat, userMessage } = await window.chats.start({
          content: message,
        })
        get().actions.upsertSnapshot({ chat, messages: [userMessage] })

        set({
          newChat: {
            messages: [],
            status: 'idle',
          },
        })
        return chat.id
      } catch (error) {
        set(state => ({
          newChat: {
            ...state.newChat,
            status: 'failed',
          },
        }))
        throw error
      }
    },
    upsertSnapshot: snapshot => {
      set(state => ({
        chatsById: upsertChat(state.chatsById, snapshot.chat),
        messagesByChatId: {
          ...state.messagesByChatId,
          [snapshot.chat.id]: mergeMessages(
            state.messagesByChatId[snapshot.chat.id],
            snapshot.messages,
          ),
        },
      }))
    },
    applyEvent: event => {
      if (event.type === 'chat.upserted') {
        set(state => ({
          chatsById: upsertChat(state.chatsById, event.chat),
        }))
        return
      }

      if (event.type === 'message.upserted') {
        set(state => ({
          messagesByChatId: {
            ...state.messagesByChatId,
            [event.message.chatId]: mergeMessages(
              state.messagesByChatId[event.message.chatId],
              [event.message],
            ),
          },
        }))
        return
      }

      set(state => {
        const current = state.messagesByChatId[event.chatId] ?? emptyMessages
        const byId = { ...current.byId }
        delete byId[event.messageId]

        return {
          messagesByChatId: {
            ...state.messagesByChatId,
            [event.chatId]: {
              byId,
              ids: current.ids.filter(id => id !== event.messageId),
            },
          },
        }
      })
    },
    sendMessage: async (message, chatId) => {
      const optimisticMessage = createOptimisticMessage(message, chatId)

      set(state => ({
        chatsById: state.chatsById[chatId]
          ? {
              ...state.chatsById,
              [chatId]: {
                ...state.chatsById[chatId],
                generationStatus: 'generating',
                generationError: null,
              },
            }
          : state.chatsById,
        messagesByChatId: {
          ...state.messagesByChatId,
          [chatId]: mergeMessages(state.messagesByChatId[chatId], [
            optimisticMessage,
          ]),
        },
      }))

      try {
        await window.chats.send({ message, chatId })
      } catch (error) {
        set(state => {
          const current = state.messagesByChatId[chatId] ?? emptyMessages
          const byId = { ...current.byId }
          delete byId[optimisticMessage.id]

          return {
            chatsById: state.chatsById[chatId]
              ? {
                  ...state.chatsById,
                  [chatId]: {
                    ...state.chatsById[chatId],
                    generationStatus: 'failed',
                    generationError:
                      error instanceof Error
                        ? error.message
                        : 'Could not send the message.',
                  },
                }
              : state.chatsById,
            messagesByChatId: {
              ...state.messagesByChatId,
              [chatId]: {
                byId,
                ids: current.ids.filter(id => id !== optimisticMessage.id),
              },
            },
          }
        })
        throw error
      }
    },
    resetNewChat: () => {
      set({ newChat: { messages: [], status: 'idle' } })
    },
  },
}))

export const useChatFullState = () => useChatStore(state => state)
export const useChatNewChat = () => useChatStore(state => state.newChat)
export const useChatActions = () => useChatStore(state => state.actions)
export const useChat = (chatId: string | undefined) =>
  useChatStore(state => (chatId ? state.chatsById[chatId] : undefined))
export const useChatMessages = (chatId: string | undefined) =>
  useChatStore(state =>
    chatId ? (state.messagesByChatId[chatId] ?? emptyMessages) : emptyMessages,
  )
