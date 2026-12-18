import { implement } from '@orpc/server'
import { workerContract } from '@shared-contracts/rpc'
import { type AelRunner, createAelRunner, resolveAelBinaryPath } from '../ael-runner'

export interface WorkerRouterDependencies {
  readonly aelRunner?: AelRunner
}

export function createWorkerRouter(dependencies: WorkerRouterDependencies = {}) {
  const os = implement(workerContract)
  let aelRunner = dependencies.aelRunner

  const getAelRunner = (): AelRunner => {
    if (!aelRunner) {
      aelRunner = createAelRunner({ binaryPath: resolveAelBinaryPath() })
    }
    return aelRunner
  }

  return os.router({
    runtime: {
      ping: os.runtime.ping.handler(() => ({ ok: true as const })),
    },
    ael: {
      version: os.ael.version.handler(() => getAelRunner().version()),
    },
  })
}

export type WorkerRpcRouter = ReturnType<typeof createWorkerRouter>
