export type ChatGenerationStatus = 'idle' | 'generating' | 'failed'
export type MessageRole = 'user' | 'assistant'

export type Chat = {
  id: string
  title: string
  generationStatus: ChatGenerationStatus
  generationError: string | null
  created: string
  updated: string
}

export type ChatMessage = {
  id: string
  chatId: string
  role: MessageRole
  content: string
  created: string
  updated: string
}

export type StartChatInput = {
  content: string
}

export type StartChatResult = {
  chat: Chat
  userMessage: ChatMessage
}

export type SendMessageInput = {
  chatId: string
  message: string
}

export type ChatSnapshot = {
  chat: Chat
  messages: ChatMessage[]
}

export type ChatEvent =
  | { type: 'chat.upserted'; chat: Chat }
  | { type: 'message.upserted'; message: ChatMessage }
  | { type: 'message.deleted'; chatId: string; messageId: string }

export type ChatsApi = {
  start: (input: StartChatInput) => Promise<StartChatResult>
  list: () => Promise<Chat[]>
  get: (chatId: string) => Promise<ChatSnapshot>
  watch: (chatId: string) => Promise<void>
  unwatch: (chatId: string) => Promise<void>
  onChanged: (listener: (event: ChatEvent) => void) => () => void
  send: (payload: SendMessageInput) => Promise<void>
}
