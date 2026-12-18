import { implement } from '@orpc/server'
import { workerContract } from '@shared-contracts/rpc'
import { type AelRunner, createAelRunner, resolveAelBinaryPath } from '../ael-runner'
import { watchWorkspace } from '../watcher'

export interface WorkerRouterDependencies {
  readonly aelRunner?: AelRunner
  readonly watchWorkspace?: typeof watchWorkspace
}

function closeOnAbort<T>(
  iterator: AsyncIterableIterator<T>,
  signal: AbortSignal | undefined,
): AsyncIterableIterator<T> {
  if (!signal) {
    return iterator
  }
  const onAbort = () => {
    void iterator.return?.()
  }
  if (signal.aborted) {
    onAbort()
  } else {
    signal.addEventListener('abort', onAbort, { once: true })
  }
  return iterator
}

export function createWorkerRouter(dependencies: WorkerRouterDependencies = {}) {
  const os = implement(workerContract)
  let aelRunner = dependencies.aelRunner
  const watch = dependencies.watchWorkspace ?? watchWorkspace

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
    watcher: {
      watch: os.watcher.watch.handler(({ input, signal }) =>
        closeOnAbort(
          watch(
            { rootPath: input.rootPath, adrDirectory: input.adrDirectory },
            {
              signal: signal ?? undefined,
            },
          ),
          signal,
        ),
      ),
    },
  })
}

export type WorkerRpcRouter = ReturnType<typeof createWorkerRouter>
