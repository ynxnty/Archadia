import { realpath } from 'node:fs/promises'
import { resolve } from 'node:path'
import * as parcelWatcher from '@parcel/watcher'
import type { WatchEventKind, WatcherEvent } from '@shared-contracts/domain'
import { buildIgnorePaths, classifyWatchEvent, resolveAdrDirectory } from './classify'
import { createKindDebouncer, WATCH_DEBOUNCE_MS } from './debounce'
import { AsyncEventQueue } from './queue'

export interface WatcherFileEvent {
  readonly path: string
  readonly type: 'create' | 'update' | 'delete'
}

export interface WatcherSubscription {
  unsubscribe: () => Promise<void>
}

export type WatcherSubscribe = (
  directory: string,
  callback: (error: Error | null, events: WatcherFileEvent[]) => unknown,
  options: { ignore: string[] },
) => Promise<WatcherSubscription>

export interface WatchTarget {
  readonly rootPath: string
  readonly adrDirectory?: string | null | undefined
}

export interface WatchWorkspaceOptions {
  readonly signal?: AbortSignal | undefined
  readonly debounceMs?: number | undefined
  readonly subscribe?: WatcherSubscribe | undefined
}

const defaultSubscribe: WatcherSubscribe = (directory, callback, options) =>
  parcelWatcher.subscribe(directory, callback, options)

export function watchWorkspace(
  target: WatchTarget,
  options: WatchWorkspaceOptions = {},
): AsyncIterableIterator<WatcherEvent> {
  const requestedRoot = resolve(target.rootPath)
  const debounceMs = options.debounceMs ?? WATCH_DEBOUNCE_MS
  const subscribe = options.subscribe ?? defaultSubscribe

  const queue = new AsyncEventQueue<WatcherEvent>()
  const debouncer = createKindDebouncer(
    (kinds) => {
      for (const kind of kinds) {
        queue.push({ kind })
      }
    },
    { delayMs: debounceMs },
  )

  let subscription: WatcherSubscription | null = null
  let closing: Promise<void> | null = null
  let stopped = false

  let onAbort: (() => void) | undefined

  const close = (): Promise<void> => {
    if (closing) {
      return closing
    }
    stopped = true
    if (onAbort) {
      options.signal?.removeEventListener('abort', onAbort)
    }
    debouncer.cancel()
    queue.close()
    closing = (async () => {
      await initPromise
      const current = subscription
      subscription = null
      if (current) {
        try {
          await current.unsubscribe()
        } catch {
          // The subscription may already be torn down with the worker process.
        }
      }
    })()
    return closing
  }

  const initPromise = (async () => {
    if (options.signal?.aborted) {
      return
    }
    const rootPath = await realpath(requestedRoot).catch(() => requestedRoot)
    if (stopped) {
      return
    }
    const adrDirectory = await resolveAdrDirectory(rootPath, target.adrDirectory ?? null)
    if (stopped) {
      return
    }
    const ignore = await buildIgnorePaths(rootPath, adrDirectory)
    if (stopped) {
      return
    }
    const created = await subscribe(
      rootPath,
      (error, events) => {
        if (stopped) {
          return
        }
        if (error) {
          queue.fail(error)
          void close()
          return
        }
        const kinds: WatchEventKind[] = []
        for (const event of events) {
          const kind = classifyWatchEvent(rootPath, event.path, adrDirectory)
          if (kind) {
            kinds.push(kind)
          }
        }
        if (kinds.length > 0) {
          debouncer.push(kinds)
        }
      },
      { ignore },
    )
    if (stopped) {
      try {
        await created.unsubscribe()
      } catch {
        // Ignore cleanup errors after an early abort.
      }
      return
    }
    subscription = created
  })().catch((error: unknown) => {
    if (!stopped) {
      queue.fail(error)
    }
  })

  onAbort = () => {
    void close()
  }

  if (options.signal?.aborted) {
    void close()
  } else {
    options.signal?.addEventListener('abort', onAbort, { once: true })
  }

  return {
    next: () => queue.next(),
    return: async () => {
      await close()
      return { value: undefined as unknown as WatcherEvent, done: true }
    },
    [Symbol.asyncIterator]() {
      return this
    },
  }
}
