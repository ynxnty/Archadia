import { implement } from '@orpc/server'
import { workerContract } from '@shared-contracts/rpc'
import { type AelRunner, createAelRunner, resolveAelBinaryPath } from '../ael-runner'
import { evaluatePullRequestImpact, readAelIgnorePatterns } from '../impact'
import { computeArchitectureLayout } from '../layout'
import { parseAdrDocuments } from '../parser'
import { watchWorkspace } from '../watcher'
import { loadAelSpec } from './ael-spec'
import { loadAelStatus } from './ael-status'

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
      loadSpec: os.ael.loadSpec.handler(({ input }) => loadAelSpec(getAelRunner(), input.rootPath)),
      check: os.ael.check.handler(({ input }) => loadAelStatus(getAelRunner(), input.rootPath)),
    },
    adr: {
      parseDocuments: os.adr.parseDocuments.handler(({ input }) =>
        parseAdrDocuments(input.documents),
      ),
    },
    layout: {
      computeArchitecture: os.layout.computeArchitecture.handler(({ input }) =>
        computeArchitectureLayout(input),
      ),
    },
    impact: {
      evaluate: os.impact.evaluate.handler(async ({ input }) => {
        const ignorePatterns = await readAelIgnorePatterns(input.rootPath)
        return evaluatePullRequestImpact({
          snapshot: input.snapshot,
          ignorePatterns,
          files: input.files,
        })
      }),
    },
    watcher: {
      watch: os.watcher.watch.handler(async ({ input, signal }) => {
        const stream = watch(
          { rootPath: input.rootPath, adrDirectory: input.adrDirectory },
          {
            signal: signal ?? undefined,
          },
        )
        await stream.ready
        return closeOnAbort(stream, signal)
      }),
    },
  })
}

export type WorkerRpcRouter = ReturnType<typeof createWorkerRouter>
