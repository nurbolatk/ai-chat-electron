import { contextBridge, ipcRenderer } from 'electron'
import type {
  AuthResponse,
  LoginCredentials,
  RegisterCredentials,
} from '../../shared/api/auth/types.js'
import type {
  Chat,
  ChatEvent,
  ChatSnapshot,
  SendMessageInput,
  StartChatInput,
  StartChatResult,
} from '../../shared/api/chat/types.js'
import type { ApiResponse } from '../../shared/api/types.js'

const resolveAuthResponse = (response: AuthResponse) => {
  if (response.error) {
    throw new Error(response.error)
  }

  return response.result
}

const resolveChatResponse = <T,>(
  response: {
    result: T | null
    error: string | null
  },
  defaultErrorMessage?: string,
) => {
  if (response.error || response.result === null) {
    throw new Error(response.error ?? defaultErrorMessage)
  }

  return response.result
}

contextBridge.exposeInMainWorld('auth', {
  getSession: async () => ipcRenderer.invoke('auth:getSession'),
  logIn: async (credentials: LoginCredentials) => {
    const response = await ipcRenderer.invoke('auth:logIn', credentials)
    return resolveAuthResponse(response)
  },
  logOut: async () => ipcRenderer.invoke('auth:logOut'),
  register: async (credentials: RegisterCredentials) => {
    const response = await ipcRenderer.invoke('auth:register', credentials)
    return resolveAuthResponse(response)
  },
})

contextBridge.exposeInMainWorld('chats', {
  start: async (input: StartChatInput) => {
    const response = (await ipcRenderer.invoke(
      'chats:start',
      input,
    )) as ApiResponse<StartChatResult>
    return resolveChatResponse(response, 'chats:start')
  },
  list: async () => {
    const response = (await ipcRenderer.invoke('chats:list')) as ApiResponse<
      Chat[]
    >
    return resolveChatResponse(response, 'chats:list')
  },
  get: async (chatId: string) => {
    const response = (await ipcRenderer.invoke(
      'chats:get',
      chatId,
    )) as ApiResponse<ChatSnapshot>
    return resolveChatResponse(response, 'chats:get')
  },
  watch: async (chatId: string) => {
    const response = (await ipcRenderer.invoke(
      'chats:watch',
      chatId,
    )) as ApiResponse<void>
    resolveChatResponse(response, 'chats:watch')
  },
  unwatch: async (chatId: string) => {
    const response = (await ipcRenderer.invoke(
      'chats:unwatch',
      chatId,
    )) as ApiResponse<void>
    resolveChatResponse(response, 'chats:unwatch')
  },
  onChanged: (listener: (event: ChatEvent) => void) => {
    const handleChanged = (
      _event: Electron.IpcRendererEvent,
      event: ChatEvent,
    ) => listener(event)
    ipcRenderer.on('chats:changed', handleChanged)
    return () => ipcRenderer.removeListener('chats:changed', handleChanged)
  },
  send: async (input: SendMessageInput) => {
    const response = (await ipcRenderer.invoke(
      'chats:send',
      input,
    )) as ApiResponse<ChatSnapshot>
    resolveChatResponse(response, 'chats:send')
  },
})
