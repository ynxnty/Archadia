import { implement } from '@orpc/server'
import { appContract } from '@shared-contracts/rpc'
import type { UpdateService } from '../app/update-check'
import type { AppearanceSettingsRepository } from '../db/repositories/appearance-settings'
import type { GithubSyncScheduler } from '../github/sync/scheduler'
import type { GithubSyncService } from '../github/sync/service'
import type { AuthService } from '../security/auth/service'
import type { AdrService } from '../workspace/adr-service'
import type { AelSpecService } from '../workspace/ael-spec-service'
import {
  AdrNotFoundError,
  InvalidAdrDirectoryError,
  NotAGitRepositoryError,
  WorkspaceNotFoundError,
} from '../workspace/errors'
import type { WorkspaceService } from '../workspace/service'
import type { WorkspaceWatcherService } from '../workspace/watcher-service'

export interface MainRpcDependencies {
  getVersion: () => string
  appearanceSettings: AppearanceSettingsRepository
  workspaceService: WorkspaceService
  workspaceWatcherService?: WorkspaceWatcherService | undefined
  authService: AuthService
  updateService?: UpdateService | undefined
  githubSyncService?: GithubSyncService | undefined
  githubSyncScheduler?: Pick<GithubSyncScheduler, 'setActiveWorkspace'> | undefined
  aelVersion?: (() => Promise<string>) | undefined
  aelSpecService?: AelSpecService | undefined
  adrService?: AdrService | undefined
  pickFolder: () => Promise<string | null>
}

export function createMainRouter(dependencies: MainRpcDependencies) {
  const os = implement(appContract)

  return os.router({
    app: {
      version: os.app.version.handler(() => dependencies.getVersion()),
      appearance: {
        get: os.app.appearance.get.handler(() => dependencies.appearanceSettings.get()),
        set: os.app.appearance.set.handler(({ input }) =>
          dependencies.appearanceSettings.set(input),
        ),
      },
      updates: {
        check: os.app.updates.check.handler(({ input }) => {
          if (!dependencies.updateService) {
            throw new Error('Update service is not configured')
          }
          return dependencies.updateService.check(
            input?.force === undefined ? {} : { force: input.force },
          )
        }),
      },
    },
    workspace: {
      register: os.workspace.register.handler(async ({ input, errors }) => {
        try {
          return await dependencies.workspaceService.register(input.path)
        } catch (error) {
          if (error instanceof NotAGitRepositoryError) {
            throw errors.NOT_A_GIT_REPOSITORY({
              message: 'The specified path is not a Git repository',
              data: { reason: error.reason },
            })
          }
          throw error
        }
      }),
      list: os.workspace.list.handler(() => dependencies.workspaceService.list()),
      remove: os.workspace.remove.handler(async ({ input }) => {
        const removed = dependencies.workspaceService.remove(input.id)
        if (removed) {
          await dependencies.workspaceWatcherService?.stop(input.id)
        }
        return { removed }
      }),
      currentBranch: os.workspace.currentBranch.handler(async ({ input, errors }) => {
        try {
          return { branch: await dependencies.workspaceService.currentBranch(input.id) }
        } catch (error) {
          if (error instanceof WorkspaceNotFoundError) {
            throw errors.WORKSPACE_NOT_FOUND({
              message: 'Workspace not found',
              data: { workspaceId: error.workspaceId },
            })
          }
          throw error
        }
      }),
      watch: os.workspace.watch.handler(async ({ input, signal, errors }) => {
        if (!dependencies.workspaceWatcherService) {
          throw new Error('Workspace watcher is not configured')
        }
        try {
          return await dependencies.workspaceWatcherService.watch(input.id, signal ?? undefined)
        } catch (error) {
          if (error instanceof WorkspaceNotFoundError) {
            throw errors.WORKSPACE_NOT_FOUND({
              message: 'Workspace not found',
              data: { workspaceId: error.workspaceId },
            })
          }
          throw error
        }
      }),
    },
    dialog: {
      pickFolder: os.dialog.pickFolder.handler(async () => ({
        path: await dependencies.pickFolder(),
      })),
    },
    auth: {
      status: os.auth.status.handler(() => dependencies.authService.getStatus()),
      setPat: os.auth.setPat.handler(({ input }) => dependencies.authService.setPat(input.token)),
      removePat: os.auth.removePat.handler(() => dependencies.authService.removePat()),
    },
    github: {
      sync: os.github.sync.handler(({ input }) => {
        if (!dependencies.githubSyncService) {
          throw new Error('GitHub sync service is not configured')
        }
        return dependencies.githubSyncService.syncWorkspace(input.id)
      }),
      list: os.github.list.handler(({ input }) => {
        if (!dependencies.githubSyncService) {
          throw new Error('GitHub sync service is not configured')
        }
        return dependencies.githubSyncService.listWorkspaceItems(input.id)
      }),
      openPullRequestCounts: os.github.openPullRequestCounts.handler(() => {
        if (!dependencies.githubSyncService) {
          throw new Error('GitHub sync service is not configured')
        }
        return dependencies.githubSyncService.listOpenPullRequestCounts()
      }),
      setActiveWorkspace: os.github.setActiveWorkspace.handler(({ input }) => {
        if (!dependencies.githubSyncScheduler) {
          throw new Error('GitHub sync scheduler is not configured')
        }
        dependencies.githubSyncScheduler.setActiveWorkspace(input.id)
        return { id: input.id }
      }),
    },
    adr: {
      directory: os.adr.directory.handler(async ({ input, errors }) => {
        if (!dependencies.adrService) {
          throw new Error('ADR service is not configured')
        }
        try {
          return await dependencies.adrService.directory(input.id)
        } catch (error) {
          if (error instanceof WorkspaceNotFoundError) {
            throw errors.WORKSPACE_NOT_FOUND({
              message: 'Workspace not found',
              data: { workspaceId: error.workspaceId },
            })
          }
          throw error
        }
      }),
      setDirectory: os.adr.setDirectory.handler(async ({ input, errors }) => {
        if (!dependencies.adrService) {
          throw new Error('ADR service is not configured')
        }
        try {
          return await dependencies.adrService.setDirectory(input.id, input.directory)
        } catch (error) {
          if (error instanceof WorkspaceNotFoundError) {
            throw errors.WORKSPACE_NOT_FOUND({
              message: 'Workspace not found',
              data: { workspaceId: error.workspaceId },
            })
          }
          if (error instanceof InvalidAdrDirectoryError) {
            throw errors.INVALID_ADR_DIRECTORY({
              message: 'The ADR directory must be inside the workspace',
              data: { reason: error.reason },
            })
          }
          throw error
        }
      }),
      list: os.adr.list.handler(async ({ input, errors }) => {
        if (!dependencies.adrService) {
          throw new Error('ADR service is not configured')
        }
        try {
          return await dependencies.adrService.list(input.id)
        } catch (error) {
          if (error instanceof WorkspaceNotFoundError) {
            throw errors.WORKSPACE_NOT_FOUND({
              message: 'Workspace not found',
              data: { workspaceId: error.workspaceId },
            })
          }
          throw error
        }
      }),
      detail: os.adr.detail.handler(async ({ input, errors }) => {
        if (!dependencies.adrService) {
          throw new Error('ADR service is not configured')
        }
        try {
          return await dependencies.adrService.detail(input.id, input.adrId)
        } catch (error) {
          if (error instanceof WorkspaceNotFoundError) {
            throw errors.WORKSPACE_NOT_FOUND({
              message: 'Workspace not found',
              data: { workspaceId: error.workspaceId },
            })
          }
          if (error instanceof AdrNotFoundError) {
            throw errors.ADR_NOT_FOUND({
              message: 'ADR not found',
              data: { workspaceId: error.workspaceId, adrId: error.adrId },
            })
          }
          throw error
        }
      }),
    },
    ael: {
      version: os.ael.version.handler(() => {
        if (!dependencies.aelVersion) {
          throw new Error('AEL runner is not configured')
        }
        return dependencies.aelVersion()
      }),
      spec: os.ael.spec.handler(async ({ input, errors }) => {
        if (!dependencies.aelSpecService) {
          throw new Error('AEL spec service is not configured')
        }
        try {
          return await dependencies.aelSpecService.get(input.id)
        } catch (error) {
          if (error instanceof WorkspaceNotFoundError) {
            throw errors.WORKSPACE_NOT_FOUND({
              message: 'Workspace not found',
              data: { workspaceId: error.workspaceId },
            })
          }
          throw error
        }
      }),
      refresh: os.ael.refresh.handler(async ({ input, errors }) => {
        if (!dependencies.aelSpecService) {
          throw new Error('AEL spec service is not configured')
        }
        try {
          return await dependencies.aelSpecService.refresh(input.id)
        } catch (error) {
          if (error instanceof WorkspaceNotFoundError) {
            throw errors.WORKSPACE_NOT_FOUND({
              message: 'Workspace not found',
              data: { workspaceId: error.workspaceId },
            })
          }
          throw error
        }
      }),
    },
  })
}

export type MainRpcRouter = ReturnType<typeof createMainRouter>
