import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { app, BrowserWindow, dialog, session, shell } from 'electron'
import { type DatabaseConnection, openAppDatabase } from '../db'
import { createAdrSettingsRepository } from '../db/repositories/adr-settings'
import { createAelSpecRepository } from '../db/repositories/ael-spec'
import { createAelStatusRepository } from '../db/repositories/ael-status'
import { createAppearanceSettingsRepository } from '../db/repositories/appearance-settings'
import { createGithubSyncCacheRepository } from '../db/repositories/github-cache'
import { createGithubCredentialRepository } from '../db/repositories/github-credentials'
import { createGraphLayoutCacheRepository } from '../db/repositories/graph-layout-cache'
import { createNodePositionRepository } from '../db/repositories/node-positions'
import { createSearchRepository } from '../db/repositories/search'
import { createWorkspaceRepository } from '../db/repositories/workspaces'
import { createGithubRestClient } from '../github/client/rest-client'
import { type GithubSyncScheduler, startGithubSyncScheduler } from '../github/sync/scheduler'
import { createGithubSyncService } from '../github/sync/service'
import { createMainRpcHandler } from '../rpc/handler'
import { attachRendererRpc } from '../rpc/renderer-adapter'
import { createMainRouter } from '../rpc/router'
import { createAuthService } from '../security/auth/service'
import { probeGhCli } from '../security/gh-cli/token'
import { createElectronSafeStorage } from '../security/keychain/electron-safe-storage'
import { createPatStore } from '../security/keychain/pat-store'
import { createAdrService } from '../workspace/adr-service'
import { createAelSpecService } from '../workspace/ael-spec-service'
import { createAelStatusService } from '../workspace/ael-status-service'
import { createGraphLayoutService } from '../workspace/graph-layout-service'
import { createImpactService } from '../workspace/impact-service'
import { createLinkService } from '../workspace/link-service'
import { createSearchService } from '../workspace/search-service'
import { createWorkspaceService } from '../workspace/service'
import {
  createWorkspaceWatcherService,
  type WorkspaceWatcherService,
} from '../workspace/watcher-service'
import { applyContentSecurityPolicy } from './csp'
import { createExternalLinkOpener } from './external-links'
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
let workspaceWatcherService: WorkspaceWatcherService | undefined
let updateCheckScheduler: UpdateCheckScheduler | undefined
let githubSyncScheduler: GithubSyncScheduler | undefined

app.whenReady().then(() => {
  databaseConnection = openAppDatabase(app.getPath('userData'))

  const rendererUrl = resolveRendererUrl()

  applyContentSecurityPolicy(session.defaultSession, { devServerUrl: rendererUrl })

  const appearanceSettings = createAppearanceSettingsRepository(databaseConnection.db)
  const searchRepository = createSearchRepository(databaseConnection.db)
  const workspaceService = createWorkspaceService({
    repository: createWorkspaceRepository(databaseConnection.db),
  })
  workerConnection = startUtilityWorker(join(__dirname, 'worker.js'))
  const aelSpecService = createAelSpecService({
    repository: createAelSpecRepository(databaseConnection.db),
    findWorkspace: (id) => workspaceService.get(id),
    loadSpec: (input) => {
      if (!workerConnection) {
        return Promise.reject(new Error('The background worker is unavailable'))
      }
      return workerConnection.client.ael.loadSpec(input)
    },
  })
  const adrService = createAdrService({
    findWorkspace: (id) => workspaceService.get(id),
    settings: createAdrSettingsRepository(databaseConnection.db),
    parseDocuments: (input) => {
      if (!workerConnection) {
        return Promise.reject(new Error('The background worker is unavailable'))
      }
      return workerConnection.client.adr.parseDocuments({ documents: [...input.documents] })
    },
    getAelComponents: async (id) => {
      const spec = await aelSpecService.get(id)
      return spec.status === 'ready' ? (spec.snapshot?.components ?? null) : null
    },
    searchIndex: searchRepository,
  })
  const aelStatusService = createAelStatusService({
    repository: createAelStatusRepository(databaseConnection.db),
    findWorkspace: (id) => workspaceService.get(id),
    checkStatus: (input) => {
      if (!workerConnection) {
        return Promise.reject(new Error('The background worker is unavailable'))
      }
      return workerConnection.client.ael.check(input)
    },
  })
  const graphLayoutService = createGraphLayoutService({
    repository: createGraphLayoutCacheRepository(databaseConnection.db),
    nodePositions: createNodePositionRepository(databaseConnection.db),
    getSpec: (id) => aelSpecService.get(id),
    computeLayout: (input) => {
      if (!workerConnection) {
        return Promise.reject(new Error('The background worker is unavailable'))
      }
      return workerConnection.client.layout.computeArchitecture(input)
    },
  })
  workspaceWatcherService = createWorkspaceWatcherService({
    findWorkspace: (id) => workspaceService.get(id),
    watchWorkspace: (input, options) => {
      if (!workerConnection) {
        return Promise.reject(new Error('The background worker is unavailable'))
      }
      const workerOptions = options?.signal ? { signal: options.signal } : {}
      return workerConnection.client.watcher.watch(input, workerOptions)
    },
    onEvent: async (workspaceId, kind) => {
      await Promise.all([
        aelSpecService.handleWatchEvent(workspaceId, kind).catch(() => {
          // Keep watching even if a single AEL reload fails.
        }),
        aelStatusService.handleWatchEvent(workspaceId, kind).catch(() => {
          // Keep watching even if a single AEL status check fails.
        }),
        kind === 'adr'
          ? adrService.list(workspaceId).catch(() => {
              // Keep watching even if re-indexing ADRs fails.
            })
          : undefined,
      ])
    },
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
  const githubSyncService = createGithubSyncService({
    cache: createGithubSyncCacheRepository(databaseConnection.db),
    restClient: createGithubRestClient({
      baseUrl: process.env.ARCHADIA_GITHUB_API_URL,
      getAccessToken: async () => (await authService.getAccessToken())?.token ?? null,
    }),
    findWorkspace: (id) => workspaceService.get(id),
    listWorkspaces: () => workspaceService.list(),
    searchIndex: searchRepository,
  })
  const searchService = createSearchService({
    repository: searchRepository,
    findWorkspace: (id) => workspaceService.get(id),
  })
  const impactService = createImpactService({
    findWorkspace: (id) => workspaceService.get(id),
    getSpec: (id) => aelSpecService.get(id),
    getPullRequestFiles: (id, number) => githubSyncService.getPullRequestFiles(id, number),
    evaluate: (input) => {
      if (!workerConnection) {
        return Promise.reject(new Error('The background worker is unavailable'))
      }
      return workerConnection.client.impact.evaluate(input)
    },
  })
  const linkService = createLinkService({
    findWorkspace: (id) => workspaceService.get(id),
    listGithubItems: (id) => githubSyncService.listWorkspaceItems(id),
    getClosingIssues: (id, pullNumber) => githubSyncService.getClosingIssues(id, pullNumber),
    evaluateImpact: (id, pullNumber) => impactService.evaluatePullRequest(id, pullNumber),
    listAdrs: (id) => adrService.list(id),
  })
  githubSyncScheduler = startGithubSyncScheduler({
    syncAll: () => githubSyncService.syncAllWorkspaces(),
    syncWorkspace: (id) => githubSyncService.syncWorkspace(id),
  })
  const rpcHandler = createMainRpcHandler(
    createMainRouter({
      getVersion: () => app.getVersion(),
      appearanceSettings,
      workspaceService,
      workspaceWatcherService,
      authService,
      updateService,
      githubSyncService,
      impactService,
      linkService,
      searchService,
      githubSyncScheduler,
      aelVersion: () => {
        if (!workerConnection) {
          throw new Error('The background worker is unavailable')
        }
        return workerConnection.client.ael.version()
      },
      aelSpecService,
      aelStatusService,
      graphLayoutService,
      adrService,
      externalLinkOpener: createExternalLinkOpener({
        openExternal: (url) => shell.openExternal(url),
      }),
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
  githubSyncScheduler?.stop()
  githubSyncScheduler = undefined
  updateCheckScheduler?.stop()
  updateCheckScheduler = undefined
  void workspaceWatcherService?.stopAll()
  workspaceWatcherService = undefined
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
