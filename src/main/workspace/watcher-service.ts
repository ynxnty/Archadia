import type { WatchEventKind, Workspace, WorkspaceWatchEvent } from '@shared-contracts/domain'
import { WorkspaceNotFoundError } from './errors'

export interface WorkspaceWatchSourceInput {
  readonly rootPath: string
  readonly adrDirectory: string | null
}

export interface WorkspaceWatchSourceOptions {
  readonly signal?: AbortSignal | undefined
}

export type WorkspaceWatchSource = (
  input: WorkspaceWatchSourceInput,
  options?: WorkspaceWatchSourceOptions,
) => Promise<AsyncIterable<{ readonly kind: WatchEventKind }>>

export interface WorkspaceWatcherServiceDependencies {
  readonly findWorkspace: (workspaceId: string) => Workspace | undefined
  readonly watchWorkspace: WorkspaceWatchSource
  readonly onEvent?:
    | ((workspaceId: string, kind: WatchEventKind) => void | Promise<void>)
    | undefined
}

export interface WorkspaceWatcherService {
  readonly watch: (
    workspaceId: string,
    signal?: AbortSignal,
  ) => Promise<AsyncIterableIterator<WorkspaceWatchEvent>>
  readonly stop: (workspaceId?: string) => Promise<void>
  readonly stopAll: () => Promise<void>
}

class WorkspaceEventQueue implements AsyncIterable<WorkspaceWatchEvent> {
  private readonly values: WorkspaceWatchEvent[] = []
  private waiter: {
    resolve: (result: IteratorResult<WorkspaceWatchEvent>) => void
    reject: (error: unknown) => void
  } | null = null
  private closed = false
  private failure: { error: unknown } | null = null

  push(value: WorkspaceWatchEvent): void {
    if (this.closed) {
      return
    }
    if (this.waiter) {
      const waiter = this.waiter
      this.waiter = null
      waiter.resolve({ value, done: false })
      return
    }
    this.values.push(value)
  }

  fail(error: unknown): void {
    if (this.closed) {
      return
    }
    this.closed = true
    this.values.length = 0
    if (this.waiter) {
      const waiter = this.waiter
      this.waiter = null
      waiter.reject(error)
      return
    }
    this.failure = { error }
  }

  close(): void {
    if (this.closed) {
      return
    }
    this.closed = true
    this.values.length = 0
    if (this.waiter) {
      const waiter = this.waiter
      this.waiter = null
      waiter.resolve({ value: undefined as unknown as WorkspaceWatchEvent, done: true })
    }
  }

  next(): Promise<IteratorResult<WorkspaceWatchEvent>> {
    if (this.failure) {
      const { error } = this.failure
      this.failure = null
      return Promise.reject(error)
    }
    if (this.values.length > 0) {
      const value = this.values.shift() as WorkspaceWatchEvent
      return Promise.resolve({ value, done: false })
    }
    if (this.closed) {
      return Promise.resolve({
        value: undefined as unknown as WorkspaceWatchEvent,
        done: true,
      })
    }
    return new Promise((resolve, reject) => {
      this.waiter = { resolve, reject }
    })
  }

  return(): Promise<IteratorResult<WorkspaceWatchEvent>> {
    this.close()
    return Promise.resolve({
      value: undefined as unknown as WorkspaceWatchEvent,
      done: true,
    })
  }

  [Symbol.asyncIterator](): AsyncIterator<WorkspaceWatchEvent> {
    return this
  }
}

export function createWorkspaceWatcherService(
  dependencies: WorkspaceWatcherServiceDependencies,
): WorkspaceWatcherService {
  interface ActiveSession {
    readonly workspaceId: string
    readonly stop: () => Promise<void>
  }

  let active: ActiveSession | null = null

  async function watch(
    workspaceId: string,
    signal?: AbortSignal,
  ): Promise<AsyncIterableIterator<WorkspaceWatchEvent>> {
    const workspace = dependencies.findWorkspace(workspaceId)
    if (!workspace) {
      throw new WorkspaceNotFoundError(workspaceId)
    }

    if (active) {
      await active.stop()
    }

    const controller = new AbortController()
    const queue = new WorkspaceEventQueue()
    const events: AsyncIterableIterator<WorkspaceWatchEvent> = {
      next: () => queue.next(),
      return: async () => {
        await stop()
        return {
          value: undefined as unknown as WorkspaceWatchEvent,
          done: true,
        }
      },
      [Symbol.asyncIterator]() {
        return this
      },
    }
    let sourceIterator: AsyncIterator<{ readonly kind: WatchEventKind }> | null = null
    let stopPromise: Promise<void> | null = null
    let stopRequested = false

    const session: ActiveSession = {
      workspaceId,
      stop: () => stop(),
    }

    const onExternalAbort = () => {
      void stop()
    }

    function stop(): Promise<void> {
      if (stopPromise) {
        return stopPromise
      }
      stopRequested = true
      controller.abort()
      signal?.removeEventListener('abort', onExternalAbort)
      queue.close()
      stopPromise = (async () => {
        const current = sourceIterator
        sourceIterator = null
        if (current) {
          try {
            await current.return?.()
          } catch {
            // The worker stream may already be closed when its port is disposed.
          }
        }
        if (active === session) {
          active = null
        }
      })()
      return stopPromise
    }

    active = session

    if (signal) {
      if (signal.aborted) {
        await stop()
        return events
      }
      signal.addEventListener('abort', onExternalAbort, { once: true })
    }

    let iterator: AsyncIterator<{ readonly kind: WatchEventKind }>
    try {
      const iterable = await dependencies.watchWorkspace(
        { rootPath: workspace.localPath, adrDirectory: null },
        { signal: controller.signal },
      )
      iterator = iterable[Symbol.asyncIterator]()
    } catch (error) {
      const wasStopped = stopRequested || Boolean(signal?.aborted)
      await stop()
      if (wasStopped) {
        return events
      }
      throw error
    }

    if (stopRequested) {
      try {
        await iterator.return?.()
      } catch {
        // Ignore cleanup errors after an early abort.
      }
      return events
    }

    sourceIterator = iterator

    void (async () => {
      try {
        while (!stopRequested) {
          const result = await iterator.next()
          if (result.done) {
            break
          }
          if (!stopRequested) {
            try {
              await dependencies.onEvent?.(workspaceId, result.value.kind)
            } catch {
              // Internal listeners must not break the workspace watch stream.
            }
            if (!stopRequested) {
              queue.push({ workspaceId, kind: result.value.kind })
            }
          }
        }
      } catch (error) {
        if (!stopRequested) {
          queue.fail(error)
        }
      } finally {
        await stop()
      }
    })()

    return events
  }

  async function stop(workspaceId?: string): Promise<void> {
    if (!active) {
      return
    }
    if (workspaceId !== undefined && active.workspaceId !== workspaceId) {
      return
    }
    await active.stop()
  }

  return {
    watch,
    stop,
    stopAll: () => stop(),
  }
}
