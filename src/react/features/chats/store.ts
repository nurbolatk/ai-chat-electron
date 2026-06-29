import { create } from 'zustand'
import type { Chat } from '../../../shared/api/chat/types'

type ChatsActions = {
  list: () => Promise<void>
}

type ChatsState = {
  chats: Chat[]
  actions: ChatsActions
}

const useChatsStore = create<ChatsState>(set => ({
  chats: [],

  actions: {
    list: async () => {
      const result = await window.chats.list()
      set({
        chats: result,
      })
    },
  },
}))

export const useChats = () => useChatsStore(state => state.chats)

export const useChatsActions = () => useChatsStore(state => state.actions)
