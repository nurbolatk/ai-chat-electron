export type {
  AuthSession,
  AuthUser,
  LoginCredentials,
  RegisterCredentials,
} from '../../../shared/api/auth/types'

export type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'anonymous'
