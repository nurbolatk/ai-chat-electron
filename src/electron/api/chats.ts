import { ipcMain, type IpcMainInvokeEvent, type WebContents } from 'electron'
import type PocketBase from 'pocketbase'
import type { RecordModel } from 'pocketbase'
import type {
  Chat,
  ChatEvent,
  ChatMessage,
  ChatSnapshot,
  StartChatInput,
  StartChatResult,
} from '../../shared/api/chat/types.js'
import type { ApiResponse } from '../../shared/api/types.js'
import { failure, success } from '../utils.js'

const CHAT_ID_PATTERN = /^[a-z0-9]{15}$/

const toChat = (record: RecordModel): Chat => ({
  id: record.id,
  title: record.title as string,
  generationStatus:
    record.generation_status === 'error'
      ? 'failed'
      : (record.generation_status as Chat['generationStatus']),
  generationError: (record.generation_error as string) || null,
  created: record.created,
  updated: record.updated,
})

const toMessage = (record: RecordModel): ChatMessage => ({
  id: record.id,
  chatId: record.chat as string,
  role: record.role as ChatMessage['role'],
  content: record.content as string,
  created: record.created,
  updated: record.updated,
})

type WatchRegistration = {
  chatUnsubscribe: () => Promise<void>
  messagesUnsubscribe: () => Promise<void>
}

export const registerChatsHandlers = (pb: PocketBase) => {
  const watchers = new Map<string, WatchRegistration>()
  const watcherKey = (webContents: WebContents, chatId: string) =>
    `${webContents.id}:${chatId}`

  const stopWatching = async (webContents: WebContents, chatId: string) => {
    const key = watcherKey(webContents, chatId)
    const registration = watchers.get(key)
    if (!registration) return

    watchers.delete(key)
    await Promise.all([
      registration.chatUnsubscribe(),
      registration.messagesUnsubscribe(),
    ])
  }

  const validateChatId = (chatId: string) => {
    if (!CHAT_ID_PATTERN.test(chatId)) {
      throw new Error('Invalid chat ID.')
    }
  }

  const getSnapshot = async (chatId: string): Promise<ChatSnapshot> => {
    const [chat, messages] = await Promise.all([
      pb.collection('chats').getOne(chatId),
      pb.collection('messages').getFullList({
        filter: `chat = "${chatId}"`,
        sort: 'created,id',
      }),
    ])
    return { chat: toChat(chat), messages: messages.map(toMessage) }
  }

  ipcMain.handle(
    'chats:start',
    async (
      _event: IpcMainInvokeEvent,
      input: StartChatInput,
    ): Promise<ApiResponse<StartChatResult>> => {
      const ownerId = pb.authStore.record?.id
      if (!ownerId)
        return { result: null, error: 'No authenticated PocketBase user.' }

      const content = input.content.trim()
      if (!content) return { result: null, error: 'A message is required.' }
      if (content.length > 6_000) {
        return {
          result: null,
          error: 'A message cannot exceed 16,000 characters.',
        }
      }
      let chat: RecordModel | undefined
      try {
        const createdChat = await pb.collection('chats').create({
          title: content.slice(0, 80),
          generation_status: 'generating',
          owner: ownerId,
        })
        chat = createdChat

        const message = await pb.collection('messages').create({
          chat: createdChat.id,
          role: 'user',
          content,
        })

        pb.collection('messages')
          .create({
            chat: createdChat.id,
            role: 'assistant',
            content: `Echo: ${content}`,
          })
          .then(async () => {
            await pb.collection('chats').update(createdChat.id, {
              generation_status: 'idle',
              generation_error: '',
            })
          })

        return success({
          chat: toChat(createdChat),
          userMessage: toMessage(message),
        })
      } catch (error) {
        if (chat) {
          await pb.collection('chats').update(chat.id, {
            generation_status: 'error',
            generation_error: 'Response generation failed. Please try again.',
          })
        }
        return failure(error, 'Could not start a new chat')
      }
    },
  )

  ipcMain.handle('chats:list', async (): Promise<ApiResponse<Chat[]>> => {
    try {
      const chats = await pb
        .collection('chats')
        .getFullList({ sort: '-updated' })
      return success(chats.map(toChat))
    } catch (error) {
      return failure(error, 'Could not list the chats')
    }
  })

  ipcMain.handle(
    'chats:get',
    async (
      _event: IpcMainInvokeEvent,
      chatId: string,
    ): Promise<ApiResponse<ChatSnapshot>> => {
      try {
        validateChatId(chatId)
        return success(await getSnapshot(chatId))
      } catch (error) {
        return failure(error, 'Could not fetch messages')
      }
    },
  )

  ipcMain.handle(
    'chats:watch',
    async (
      event: IpcMainInvokeEvent,
      chatId: string,
    ): Promise<ApiResponse<boolean>> => {
      const send = (change: ChatEvent) => {
        if (!event.sender.isDestroyed())
          event.sender.send('chats:changed', change)
      }

      try {
        validateChatId(chatId)
        await stopWatching(event.sender, chatId)

        const chatUnsubscribe = await pb.collection('chats').subscribe(
          chatId,
          change => {
            if (change.action !== 'delete')
              send({ type: 'chat.upserted', chat: toChat(change.record) })
          },
          { requestKey: null },
        )

        let messagesUnsubscribe: (() => Promise<void>) | undefined
        try {
          messagesUnsubscribe = await pb.collection('messages').subscribe(
            '*',
            change => {
              const message = toMessage(change.record)
              if (message.chatId !== chatId) return
              send(
                change.action === 'delete'
                  ? { type: 'message.deleted', chatId, messageId: message.id }
                  : { type: 'message.upserted', message },
              )
            },
            { filter: `chat = "${chatId}"`, requestKey: null },
          )
        } catch (error) {
          await chatUnsubscribe()
          throw error
        }

        watchers.set(watcherKey(event.sender, chatId), {
          chatUnsubscribe,
          messagesUnsubscribe,
        })
        event.sender.once(
          'destroyed',
          () => void stopWatching(event.sender, chatId),
        )
        return success(true)
      } catch (error) {
        return failure(error, 'Could not establish realtime connection')
      }
    },
  )

  ipcMain.handle(
    'chats:unwatch',
    async (
      event: IpcMainInvokeEvent,
      chatId: string,
    ): Promise<ApiResponse<void>> => {
      try {
        validateChatId(chatId)
        await stopWatching(event.sender, chatId)
        return success(undefined)
      } catch (error) {
        return failure(error, 'Could not close the realtime connection')
      }
    },
  )

  ipcMain.handle(
    'chats:send',
    async (
      _event: IpcMainInvokeEvent,
      { chatId, message }: { chatId: string; message: string },
    ): Promise<ApiResponse<boolean>> => {
      await pb.collection('chats').update(chatId, {
        generation_status: 'generating',
        generation_error: '',
      })

      await pb.collection('messages').create({
        chat: chatId,
        role: 'user',
        content: message,
      })

      pb.collection('messages')
        .create({
          chat: chatId,
          role: 'assistant',
          content: `Echo: ${message}`,
        })
        .then(() => {
          pb.collection('chats').update(chatId, {
            generation_status: 'idle',
            generation_error: '',
          })
        })

      return success(true)
    },
  )
}
