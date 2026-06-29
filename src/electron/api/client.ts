import { safeStorage } from 'electron'
import PocketBase, { AsyncAuthStore } from 'pocketbase'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

const POCKETBASE_URL = 'https://nurbolat.site'

const writeEncryptedAuth = async (authPath: string, serialized: string) => {
  if (!(await safeStorage.isAsyncEncryptionAvailable())) {
    await rm(authPath, { force: true })
    return false
  }

  await mkdir(path.dirname(authPath), { recursive: true })
  await writeFile(authPath, await safeStorage.encryptStringAsync(serialized), {
    mode: 0o600,
  })
  return true
}

const readEncryptedAuth = async (authPath: string) => {
  try {
    if (!(await safeStorage.isAsyncEncryptionAvailable())) {
      await rm(authPath, { force: true })
      return ''
    }

    const fileContent = await readFile(authPath)
    const { result, shouldReEncrypt } =
      await safeStorage.decryptStringAsync(fileContent)

    if (shouldReEncrypt) {
      await writeEncryptedAuth(authPath, result)
    }

    return result
  } catch {
    await rm(authPath, { force: true })
    return ''
  }
}

export const createPocketBaseClient = async (userDataPath: string) => {
  const authPath = path.join(userDataPath, 'pocketbase-auth.enc')
  const storedAuth = await readEncryptedAuth(authPath)

  const authStore = new AsyncAuthStore({
    initial: storedAuth,
    save: async serialized => {
      try {
        await writeEncryptedAuth(authPath, serialized)
      } catch {
        await rm(authPath, { force: true })
      }
    },
    clear: async () => {
      await rm(authPath, { force: true })
    },
  })

  return new PocketBase(POCKETBASE_URL, authStore).autoCancellation(false)
}
