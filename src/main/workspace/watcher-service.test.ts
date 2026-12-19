import type { WatchEventKind, Workspace } from '@shared-contracts/domain'
import { describe, expect, it, vi } from 'vitest'
import { WorkspaceNotFoundError } from './errors'
import {
  createWorkspaceWatcherService,
  type WorkspaceWatchSource,
  type WorkspaceWatchSourceInput,
} from './watcher-service'

class TestQueue<T> {
  private readonly values: T[] = []
  private waiter:
    | {
        resolve: (result: IteratorResult<T>) => void
        reject: (error: unknown) => void
      }
    | undefined
  private closed = false

  push(value: T): void {
    if (this.closed) return
    if (this.waiter) {
      const waiter = this.waiter
      this.waiter = undefined
      waiter.resolve({ value, done: false })
      return
    }
    this.values.push(value)
  }

  close(): void {
    if (this.closed) return
    this.closed = true
    if (this.waiter && this.values.length === 0) {
      const waiter = this.waiter
      this.waiter = undefined
      waiter.resolve({ value: undefined as T, done: true })
    }
  }

  next(): Promise<IteratorResult<T>> {
    if (this.values.length > 0) {
      return Promise.resolve({ value: this.values.shift() as T, done: false })
    }
    if (this.closed) {
      return Promise.resolve({ value: undefined as T, done: true })
    }
    return new Promise((resolve, reject) => {
      this.waiter = { resolve, reject }
    })
  }
}

interface FakeSession {
  readonly input: WorkspaceWatchSourceInput
  readonly signal: AbortSignal | undefined
  closed: boolean
  push: (kind: WatchEventKind) => void
}

function createFakeSource() {
  const sessions: FakeSession[] = []
  const watchWorkspace: WorkspaceWatchSource = vi.fn(async (input, options) => {
    const queue = new TestQueue<{ kind: WatchEventKind }>()
    const session: FakeSession = {
      input,
      signal: options?.signal,
      closed: false,
      push: (kind) => queue.push({ kind }),
    }
    options?.signal?.addEventListener(
      'abort',
      () => {
        session.closed = true
        queue.close()
      },
      { once: true },
    )
    sessions.push(session)
    return {
      [Symbol.asyncIterator]() {
        return {
          next: () => queue.next(),
          return: async () => {
            session.closed = true
            queue.close()
            return { value: undefined as unknown as { kind: WatchEventKind }, done: true }
          },
          [Symbol.asyncIterator]() {
            return this
          },
        }
      },
    }
  })

  return { watchWorkspace, sessions }
}

function workspace(id: string, localPath: string): Workspace {
  return {
    id,
    localPath,
    name: id,
    owner: null,
    issueIntegrationEnabled: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    lastOpenedAt: '2026-01-01T00:00:00.000Z',
  }
}

describe('workspace watcher service', () => {
  it('starts a watch for the workspace root and forwards events with the workspace id', async () => {
    const source = createFakeSource()
    const service = createWorkspaceWatcherService({
      findWorkspace: (id) => (id === 'ws-1' ? workspace('ws-1', '/repos/one') : undefined),
      watchWorkspace: source.watchWorkspace,
    })

    const stream = await service.watch('ws-1')

    expect(source.watchWorkspace).toHaveBeenCalledWith(
      { rootPath: '/repos/one', adrDirectory: null },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
    expect(source.sessions).toHaveLength(1)
    source.sessions[0]?.push('ael')

    await expect(stream.next()).resolves.toEqual({
      value: { workspaceId: 'ws-1', kind: 'ael' },
      done: false,
    })

    await stream.return?.()
    expect(source.sessions[0]?.closed).toBe(true)
  })

  it('stops the previous watch and its stream when switching workspaces', async () => {
    const source = createFakeSource()
    const workspaces = new Map([
      ['ws-1', workspace('ws-1', '/repos/one')],
      ['ws-2', workspace('ws-2', '/repos/two')],
    ])
    const service = createWorkspaceWatcherService({
      findWorkspace: (id) => workspaces.get(id),
      watchWorkspace: source.watchWorkspace,
    })

    const first = await service.watch('ws-1')
    const firstPending = first.next()
    const second = await service.watch('ws-2')

    expect(source.sessions).toHaveLength(2)
    expect(source.sessions[0]?.closed).toBe(true)
    expect(source.sessions[1]?.input.rootPath).toBe('/repos/two')
    await expect(firstPending).resolves.toMatchObject({ done: true })

    source.sessions[1]?.push('branch')
    await expect(second.next()).resolves.toEqual({
      value: { workspaceId: 'ws-2', kind: 'branch' },
      done: false,
    })

    await service.stopAll()
    expect(source.sessions[1]?.closed).toBe(true)
    await expect(second.next()).resolves.toMatchObject({ done: true })
  })

  it('stops the active watch when its workspace is removed or aborted', async () => {
    const source = createFakeSource()
    const service = createWorkspaceWatcherService({
      findWorkspace: () => workspace('ws-1', '/repos/one'),
      watchWorkspace: source.watchWorkspace,
    })
    const controller = new AbortController()

    const stream = await service.watch('ws-1', controller.signal)
    expect(source.sessions[0]?.closed).toBe(false)

    controller.abort()
    await vi.waitFor(() => {
      expect(source.sessions[0]?.closed).toBe(true)
    })
    await expect(stream.next()).resolves.toMatchObject({ done: true })

    const nextStream = await service.watch('ws-1')
    expect(source.sessions[1]?.closed).toBe(false)
    await service.stop('other')
    expect(source.sessions[1]?.closed).toBe(false)
    await service.stop('ws-1')
    expect(source.sessions[1]?.closed).toBe(true)
    await expect(nextStream.next()).resolves.toMatchObject({ done: true })
  })

  it('waits for async event listeners before forwarding the event', async () => {
    const source = createFakeSource()
    const order: string[] = []
    const service = createWorkspaceWatcherService({
      findWorkspace: () => workspace('ws-1', '/repos/one'),
      watchWorkspace: source.watchWorkspace,
      onEvent: async () => {
        await Promise.resolve()
        order.push('listener')
      },
    })

    const stream = await service.watch('ws-1')
    source.sessions[0]?.push('ael')

    await expect(stream.next()).resolves.toEqual({
      value: { workspaceId: 'ws-1', kind: 'ael' },
      done: false,
    })
    expect(order).toEqual(['listener'])

    await stream.return?.()
  })

  it('throws WorkspaceNotFoundError before opening a stream for unknown workspaces', async () => {
    const source = createFakeSource()
    const service = createWorkspaceWatcherService({
      findWorkspace: () => undefined,
      watchWorkspace: source.watchWorkspace,
    })

    await expect(service.watch('missing')).rejects.toBeInstanceOf(WorkspaceNotFoundError)
    expect(source.watchWorkspace).not.toHaveBeenCalled()
  })
})
