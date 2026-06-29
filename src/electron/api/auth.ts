import { ipcMain, type IpcMainInvokeEvent } from 'electron'
import { type AuthRecord } from 'pocketbase'
import type PocketBase from 'pocketbase'
import type {
  AuthSession,
  AuthUser,
  LoginCredentials,
  RegisterCredentials,
} from '../../shared/api/auth/types.js'
import { failure, success } from '../utils.js'

const AUTH_COLLECTION = 'users'

const toAuthUser = (record: AuthRecord): AuthUser | null => {
  if (!record) {
    return null
  }

  return {
    id: record.id,
    email: record.email,
    name: record.name,
  }
}

const toAuthSession = (record: AuthRecord): AuthSession | null => {
  const user = toAuthUser(record)

  return user ? { user } : null
}

export const registerAuthHandlers = (pb: PocketBase) => {
  ipcMain.handle('auth:getSession', async () => {
    if (!pb.authStore.isValid) {
      pb.authStore.clear()
      return null
    }

    try {
      const authData = await pb.collection(AUTH_COLLECTION).authRefresh()
      return toAuthSession(authData.record)
    } catch {
      pb.authStore.clear()
      return null
    }
  })

  ipcMain.handle(
    'auth:logIn',
    async (_event: IpcMainInvokeEvent, credentials: LoginCredentials) => {
      try {
        const authData = await pb
          .collection(AUTH_COLLECTION)
          .authWithPassword(credentials.email, credentials.password)
        const session = toAuthSession(authData.record)

        if (!session) {
          pb.authStore.clear()
          throw new Error('PocketBase did not return an authenticated user.')
        }

        return success(session)
      } catch (error) {
        return failure(error, 'Could not log in')
      }
    },
  )

  ipcMain.handle('auth:logOut', async () => {
    pb.authStore.clear()
  })

  ipcMain.handle(
    'auth:register',
    async (_event: IpcMainInvokeEvent, credentials: RegisterCredentials) => {
      try {
        await pb.collection(AUTH_COLLECTION).create({
          email: credentials.email,
          emailVisibility: true,
          name: credentials.name,
          password: credentials.password,
          passwordConfirm: credentials.password,
        })

        const authData = await pb
          .collection(AUTH_COLLECTION)
          .authWithPassword(credentials.email, credentials.password)
        const session = toAuthSession(authData.record)

        if (!session) {
          pb.authStore.clear()
          throw new Error('PocketBase did not return an authenticated user.')
        }

        return success(session)
      } catch (error) {
        return failure(error, 'Could not register')
      }
    },
  )
}
