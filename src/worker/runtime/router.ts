import { implement } from '@orpc/server'
import { workerContract } from '@shared-contracts/rpc'

export function createWorkerRouter() {
  const os = implement(workerContract)

  return os.router({
    runtime: {
      ping: os.runtime.ping.handler(() => ({ ok: true as const })),
    },
  })
}

export type WorkerRpcRouter = ReturnType<typeof createWorkerRouter>
