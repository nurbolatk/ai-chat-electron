import type {
  AuthSession,
  LoginCredentials,
  RegisterCredentials,
} from './features/auth/types'
import type { ChatsApi } from '../shared/api/chat/types'

declare global {
  interface Window {
    auth: {
      getSession: () => Promise<AuthSession | null>
      logIn: (credentials: LoginCredentials) => Promise<AuthSession>
      register: (credentials: RegisterCredentials) => Promise<AuthSession>
      logOut: () => Promise<void>
    }
    chats: ChatsApi
  }
}
