import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { app, BrowserWindow, session, shell } from 'electron'
import { type DatabaseConnection, openAppDatabase } from '../db'
import { createAppearanceSettingsRepository } from '../db/repositories/appearance-settings'
import { createMainRpcHandler } from '../rpc/handler'
import { attachRendererRpc } from '../rpc/renderer-adapter'
import { createMainRouter } from '../rpc/router'
import { applyContentSecurityPolicy } from './csp'
import { attachNavigationPolicy } from './navigation'
import { startUtilityWorker, type UtilityWorkerConnection } from './utility-worker'
import { createWindowConfig } from './window-config'

function resolveRendererUrl(): string | undefined {
  if (!app.isPackaged && process.env.ELECTRON_RENDERER_URL) {
    return process.env.ELECTRON_RENDERER_URL
  }
  return undefined
}

function createMainWindow(rendererUrl: string | undefined): BrowserWindow {
  const mainWindow = new BrowserWindow(createWindowConfig(join(__dirname, '../preload/index.js')))
  const rendererFile = join(__dirname, '../renderer/index.html')
  const appUrl = rendererUrl ?? pathToFileURL(rendererFile).toString()

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  attachNavigationPolicy(mainWindow.webContents, appUrl, (url) => {
    void shell.openExternal(url)
  })

  if (rendererUrl) {
    void mainWindow.loadURL(rendererUrl)
  } else {
    void mainWindow.loadFile(rendererFile)
  }

  return mainWindow
}

let databaseConnection: DatabaseConnection | undefined
let workerConnection: UtilityWorkerConnection | undefined

app.whenReady().then(() => {
  databaseConnection = openAppDatabase(app.getPath('userData'))

  const rendererUrl = resolveRendererUrl()

  applyContentSecurityPolicy(session.defaultSession, { devServerUrl: rendererUrl })

  const appearanceSettings = createAppearanceSettingsRepository(databaseConnection.db)
  const rpcHandler = createMainRpcHandler(
    createMainRouter({
      getVersion: () => app.getVersion(),
      appearanceSettings,
    }),
  )
  attachRendererRpc(rpcHandler)

  workerConnection = startUtilityWorker(join(__dirname, 'worker.js'))

  createMainWindow(rendererUrl)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow(resolveRendererUrl())
    }
  })
})

app.on('before-quit', () => {
  workerConnection?.dispose()
  workerConnection = undefined
  databaseConnection?.close()
  databaseConnection = undefined
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
