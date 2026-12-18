import { implement } from '@orpc/server'
import { appContract } from '@shared-contracts/rpc'

export interface MainRpcDependencies {
  getVersion: () => string
}

export function createMainRouter(dependencies: MainRpcDependencies) {
  const os = implement(appContract)

  return os.router({
    app: {
      version: os.app.version.handler(() => dependencies.getVersion()),
    },
  })
}

export type MainRpcRouter = ReturnType<typeof createMainRouter>
