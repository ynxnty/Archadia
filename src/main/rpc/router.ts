import { implement } from '@orpc/server'
import { appContract } from '@shared-contracts/rpc'
import type { AppearanceSettingsRepository } from '../db/repositories/appearance-settings'

export interface MainRpcDependencies {
  getVersion: () => string
  appearanceSettings: AppearanceSettingsRepository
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
    },
  })
}

export type MainRpcRouter = ReturnType<typeof createMainRouter>
