import { create } from 'zustand'
import type {
  AuthStatus,
  AuthUser,
  LoginCredentials,
  RegisterCredentials,
} from './types'

type AuthState = {
  user: AuthUser | null
  status: AuthStatus
  error: string | null
  actions: AuthActions
}

type AuthActions = {
  initialize: () => Promise<void>
  logIn: (credentials: LoginCredentials) => Promise<void>
  register: (credentials: RegisterCredentials) => Promise<void>
  logOut: () => Promise<void>
}

let initializePromise: Promise<void> | null = null

const getErrorMessage = (error: unknown) => {
  if (error instanceof Error) {
    return error.message
  }

  return 'Authentication request failed.'
}

const useAuthStore = create<AuthState>(set => ({
  user: null,
  status: 'idle',
  error: null,
  actions: {
    initialize: async () => {
      if (initializePromise) {
        return initializePromise
      }

      set({ status: 'loading', error: null })

      initializePromise = window.auth
        .getSession()
        .then(session => {
          set({
            user: session?.user ?? null,
            status: session?.user ? 'authenticated' : 'anonymous',
            error: null,
          })
        })
        .catch((error: unknown) => {
          set({
            user: null,
            status: 'anonymous',
            error: getErrorMessage(error),
          })
        })
        .finally(() => {
          initializePromise = null
        })

      return initializePromise
    },

    logIn: async credentials => {
      set({ status: 'loading', error: null })

      try {
        const session = await window.auth.logIn(credentials)

        set({
          user: session.user,
          status: 'authenticated',
          error: null,
        })
      } catch (error) {
        const message = getErrorMessage(error)

        set({
          user: null,
          status: 'anonymous',
          error: message,
        })

        throw new Error(message, { cause: error })
      }
    },

    register: async credentials => {
      set({ status: 'loading', error: null })

      try {
        const session = await window.auth.register(credentials)
        set({ user: session.user, status: 'authenticated', error: null })
      } catch (error) {
        const message = getErrorMessage(error)

        set({
          user: null,
          status: 'anonymous',
          error: message,
        })
        throw new Error(message, { cause: error })
      }
    },

    logOut: async () => {
      await window.auth.logOut()
      set({ user: null, status: 'anonymous', error: null })
    },
  },
}))

export const useCurrentUser = () => useAuthStore(state => state.user)
export const useAuthStatus = () => useAuthStore(state => state.status)
export const useAuthError = () => useAuthStore(state => state.error)
export const useAuthActions = () => useAuthStore(state => state.actions)
