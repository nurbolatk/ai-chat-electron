import { app, BrowserWindow } from 'electron'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDevelopment } from './utils.js'
import { createPocketBaseClient } from './api/client.js'
import { registerAuthHandlers } from './api/auth.js'
import { registerChatsHandlers } from './api/chats.js'
import { EventSource } from 'eventsource'

globalThis.EventSource = EventSource as typeof globalThis.EventSource

const preloadPath = fileURLToPath(
  new URL('./preload/index.cjs', import.meta.url),
)

const createWindow = () => {
  const win = new BrowserWindow({
    webPreferences: {
      preload: preloadPath,
    },
    show: false,
  })

  win.maximize()
  win.show()

  win.webContents.on('preload-error', (_event, preloadPath, error) => {
    console.error(`Failed to load preload script at ${preloadPath}`, error)
  })

  if (isDevelopment()) {
    win.loadURL('http://localhost:5173')
  } else {
    win.loadFile(path.join(app.getAppPath(), '/dist-react/index.html'))
  }
}

app.whenReady().then(async () => {
  const pocketbaseClient = await createPocketBaseClient(app.getPath('userData'))

  registerAuthHandlers(pocketbaseClient)
  registerChatsHandlers(pocketbaseClient)
  createWindow()
})
