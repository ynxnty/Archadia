import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { app, BrowserWindow, dialog, session, shell } from 'electron'
import { type DatabaseConnection, openAppDatabase } from '../db'
import { createAppearanceSettingsRepository } from '../db/repositories/appearance-settings'
import { createGithubCredentialRepository } from '../db/repositories/github-credentials'
import { createWorkspaceRepository } from '../db/repositories/workspaces'
import { createMainRpcHandler } from '../rpc/handler'
import { attachRendererRpc } from '../rpc/renderer-adapter'
import { createMainRouter } from '../rpc/router'
import { createAuthService } from '../security/auth/service'
import { probeGhCli } from '../security/gh-cli/token'
import { createElectronSafeStorage } from '../security/keychain/electron-safe-storage'
import { createPatStore } from '../security/keychain/pat-store'
import { createWorkspaceService } from '../workspace/service'
import { applyContentSecurityPolicy } from './csp'
import { attachNavigationPolicy } from './navigation'
import { createUpdateService } from './update-check'
import { startUpdateCheckScheduler, type UpdateCheckScheduler } from './update-scheduler'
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
let updateCheckScheduler: UpdateCheckScheduler | undefined

app.whenReady().then(() => {
  databaseConnection = openAppDatabase(app.getPath('userData'))

  const rendererUrl = resolveRendererUrl()

  applyContentSecurityPolicy(session.defaultSession, { devServerUrl: rendererUrl })

  const appearanceSettings = createAppearanceSettingsRepository(databaseConnection.db)
  const workspaceService = createWorkspaceService({
    repository: createWorkspaceRepository(databaseConnection.db),
  })
  const patStore = createPatStore({
    repository: createGithubCredentialRepository(databaseConnection.db),
    safeStorage: createElectronSafeStorage(),
  })
  const authService = createAuthService({
    patStore,
    probeGhCli: () => probeGhCli(),
  })
  const updateService = createUpdateService({ currentVersion: app.getVersion() })
  workerConnection = startUtilityWorker(join(__dirname, 'worker.js'))
  const rpcHandler = createMainRpcHandler(
    createMainRouter({
      getVersion: () => app.getVersion(),
      appearanceSettings,
      workspaceService,
      authService,
      updateService,
      aelVersion: () => {
        if (!workerConnection) {
          throw new Error('The background worker is unavailable')
        }
        return workerConnection.client.ael.version()
      },
      pickFolder: async () => {
        const focusedWindow = BrowserWindow.getFocusedWindow()
        const result = focusedWindow
          ? await dialog.showOpenDialog(focusedWindow, { properties: ['openDirectory'] })
          : await dialog.showOpenDialog({ properties: ['openDirectory'] })
        if (result.canceled) {
          return null
        }
        return result.filePaths[0] ?? null
      },
    }),
  )
  attachRendererRpc(rpcHandler)

  updateCheckScheduler = startUpdateCheckScheduler({
    check: () => updateService.check({ force: true }),
  })

  createMainWindow(rendererUrl)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow(resolveRendererUrl())
    }
  })
})

app.on('before-quit', () => {
  updateCheckScheduler?.stop()
  updateCheckScheduler = undefined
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
