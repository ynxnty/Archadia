import { implement } from '@orpc/server'
import { appContract } from '@shared-contracts/rpc'
import type { UpdateService } from '../app/update-check'
import type { AppearanceSettingsRepository } from '../db/repositories/appearance-settings'
import type { AuthService } from '../security/auth/service'
import { NotAGitRepositoryError } from '../workspace/errors'
import type { WorkspaceService } from '../workspace/service'

export interface MainRpcDependencies {
  getVersion: () => string
  appearanceSettings: AppearanceSettingsRepository
  workspaceService: WorkspaceService
  authService: AuthService
  updateService?: UpdateService | undefined
  aelVersion?: (() => Promise<string>) | undefined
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
      remove: os.workspace.remove.handler(({ input }) => ({
        removed: dependencies.workspaceService.remove(input.id),
      })),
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
    ael: {
      version: os.ael.version.handler(() => {
        if (!dependencies.aelVersion) {
          throw new Error('AEL runner is not configured')
        }
        return dependencies.aelVersion()
      }),
    },
  })
}

export type MainRpcRouter = ReturnType<typeof createMainRouter>
