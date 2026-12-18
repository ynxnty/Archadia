import { execFileSync } from 'node:child_process'
import { mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { MessageChannel } from 'node:worker_threads'
import { createORPCClient, isDefinedError, ORPCError } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import type { WatchEventKind } from '@shared-contracts/domain'
import type { AppRpcClient } from '@shared-contracts/rpc'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createInMemoryDatabase } from '../db/database'
import { createAppearanceSettingsRepository } from '../db/repositories/appearance-settings'
import { createWorkspaceRepository } from '../db/repositories/workspaces'
import { createWorkspaceService } from '../workspace/service'
import {
  createWorkspaceWatcherService,
  type WorkspaceWatchSource,
  type WorkspaceWatchSourceInput,
} from '../workspace/watcher-service'
import { createMainRpcHandler } from './handler'
import { createMainRouter } from './router'

const tempDirectories: string[] = []

afterEach(() => {
  for (const directory of tempDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

function createGitRepository(): string {
  const directory = mkdtempSync(join(tmpdir(), 'archadia-watch-rpc-'))
  tempDirectories.push(directory)
  execFileSync('git', ['init', '-q', directory])
  execFileSync('git', ['-C', directory, 'symbolic-ref', 'HEAD', 'refs/heads/feature/watch'])
  return realpathSync(directory)
}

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
  closed: boolean
  push: (kind: WatchEventKind) => void
}

function createFakeSource() {
  const sessions: FakeSession[] = []
  const watchWorkspace: WorkspaceWatchSource = vi.fn(async (input, options) => {
    const queue = new TestQueue<{ kind: WatchEventKind }>()
    const session: FakeSession = {
      input,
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

function setup(options: {
  workspacePaths?: Record<string, string>
  source: ReturnType<typeof createFakeSource>
}) {
  const database = createInMemoryDatabase()
  const workspaceService = createWorkspaceService({
    repository: createWorkspaceRepository(database.db),
  })
  const workspaceWatcherService = createWorkspaceWatcherService({
    findWorkspace: (id) => workspaceService.get(id),
    watchWorkspace: options.source.watchWorkspace,
  })
  const unauthenticatedStatus = {
    authenticated: false,
    method: 'unauthenticated' as const,
    keyringAvailable: true,
    pat: { configured: false, storage: null },
    ghCli: { available: false, authenticated: false },
  }
  const router = createMainRouter({
    getVersion: () => '1.0.0',
    appearanceSettings: createAppearanceSettingsRepository(database.db),
    workspaceService,
    workspaceWatcherService,
    authService: {
      getStatus: async () => unauthenticatedStatus,
      setPat: async () => unauthenticatedStatus,
      removePat: async () => unauthenticatedStatus,
      getAccessToken: async () => null,
    },
    pickFolder: async () => null,
  })
  const { port1: serverPort, port2: clientPort } = new MessageChannel()
  const handler = createMainRpcHandler(router)
  handler.upgrade(serverPort)
  serverPort.start()
  const link = new RPCLink({ port: clientPort })
  const client = createORPCClient<AppRpcClient>(link)
  clientPort.start()

  return {
    client,
    workspaceService,
    close: () => {
      serverPort.close()
      clientPort.close()
      database.close()
    },
  }
}

describe('workspace watch and branch RPC over MessagePort', () => {
  it('streams typed watch events and cleans up the previous watch when switching', async () => {
    const source = createFakeSource()
    const test = setup({ source })

    try {
      const firstWorkspace = await test.client.workspace.register({
        path: createGitRepository(),
      })
      const secondWorkspace = await test.client.workspace.register({
        path: createGitRepository(),
      })

      const first = await test.client.workspace.watch({ id: firstWorkspace.workspace.id })
      expect(source.sessions[0]?.input.rootPath).toBe(firstWorkspace.workspace.localPath)

      source.sessions[0]?.push('ael')
      await expect(first.next()).resolves.toEqual({
        value: { workspaceId: firstWorkspace.workspace.id, kind: 'ael' },
        done: false,
      })

      const firstAfterSwitch = first.next()
      const second = await test.client.workspace.watch({ id: secondWorkspace.workspace.id })
      expect(source.sessions[0]?.closed).toBe(true)
      await expect(firstAfterSwitch).resolves.toMatchObject({ done: true })

      source.sessions[1]?.push('branch')
      await expect(second.next()).resolves.toEqual({
        value: { workspaceId: secondWorkspace.workspace.id, kind: 'branch' },
        done: false,
      })

      const abortController = new AbortController()
      const third = await test.client.workspace.watch(
        { id: secondWorkspace.workspace.id },
        { signal: abortController.signal },
      )
      expect(source.sessions[1]?.closed).toBe(true)
      expect(source.sessions).toHaveLength(3)

      abortController.abort()
      await vi.waitFor(() => {
        expect(source.sessions[2]?.closed).toBe(true)
      })
      await expect(third.next()).rejects.toBeDefined()
      await expect(second.next()).resolves.toMatchObject({ done: true })
    } finally {
      test.close()
    }
  })

  it('stops the workspace watch when the workspace is removed', async () => {
    const source = createFakeSource()
    const test = setup({ source })

    try {
      const registered = await test.client.workspace.register({ path: createGitRepository() })
      const stream = await test.client.workspace.watch({ id: registered.workspace.id })
      const next = stream.next()
      expect(source.sessions[0]?.closed).toBe(false)

      await expect(test.client.workspace.remove({ id: registered.workspace.id })).resolves.toEqual({
        removed: true,
      })
      await expect(next).resolves.toMatchObject({ done: true })
      expect(source.sessions[0]?.closed).toBe(true)
    } finally {
      test.close()
    }
  })

  it('returns the current branch and a typed error for unknown workspaces', async () => {
    const source = createFakeSource()
    const test = setup({ source })

    try {
      const repository = createGitRepository()
      const registered = await test.client.workspace.register({ path: repository })

      await expect(
        test.client.workspace.currentBranch({ id: registered.workspace.id }),
      ).resolves.toEqual({ branch: 'feature/watch' })

      execFileSync('git', ['-C', repository, 'symbolic-ref', 'HEAD', 'refs/heads/feature/renamed'])
      await expect(
        test.client.workspace.currentBranch({ id: registered.workspace.id }),
      ).resolves.toEqual({ branch: 'feature/renamed' })

      const missingError = await test.client.workspace
        .currentBranch({ id: 'missing' })
        .catch((caught: unknown) => caught)
      expect(missingError).toBeInstanceOf(ORPCError)
      expect(isDefinedError(missingError)).toBe(true)
      expect(missingError).toMatchObject({
        code: 'WORKSPACE_NOT_FOUND',
        data: { workspaceId: 'missing' },
      })

      const watchError = await test.client.workspace
        .watch({ id: 'missing' })
        .catch((caught: unknown) => caught)
      expect(watchError).toBeInstanceOf(ORPCError)
      expect(isDefinedError(watchError)).toBe(true)
      expect(watchError).toMatchObject({
        code: 'WORKSPACE_NOT_FOUND',
        data: { workspaceId: 'missing' },
      })

      await expect(test.client.workspace.currentBranch({ id: '' })).rejects.toMatchObject({
        code: 'BAD_REQUEST',
      })
      await expect(test.client.workspace.watch({ id: '' })).rejects.toMatchObject({
        code: 'BAD_REQUEST',
      })
    } finally {
      test.close()
    }
  })
})
