import { MessageChannel } from 'node:worker_threads'
import { createORPCClient } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import type { WatchEventKind } from '@shared-contracts/domain'
import type { WorkerRpcClient } from '@shared-contracts/rpc'
import { describe, expect, it, vi } from 'vitest'
import { createWorkerRpcHandler } from './handler'
import { createWorkerRouter } from './router'

class TestQueue<T> {
  private readonly values: T[] = []
  private waiter: { resolve: (result: IteratorResult<T>) => void } | undefined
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
    return new Promise((resolve) => {
      this.waiter = { resolve }
    })
  }
}

describe('worker watcher RPC over MessagePort', () => {
  it('streams debounced events and tears the watch down when the stream is canceled', async () => {
    const queue = new TestQueue<{ kind: WatchEventKind }>()
    let closed = false
    const watchWorkspace = vi.fn(() => ({
      ready: Promise.resolve(),
      next: () => queue.next(),
      return: async () => {
        closed = true
        queue.close()
        return { value: undefined as unknown as { kind: WatchEventKind }, done: true }
      },
      [Symbol.asyncIterator]() {
        return this
      },
    }))

    const { port1: serverPort, port2: clientPort } = new MessageChannel()
    const handler = createWorkerRpcHandler(createWorkerRouter({ watchWorkspace }))
    handler.upgrade(serverPort)
    serverPort.start()

    const link = new RPCLink({ port: clientPort })
    const client = createORPCClient<WorkerRpcClient>(link)
    clientPort.start()

    try {
      const stream = await client.watcher.watch({
        rootPath: '/tmp/workspace',
        adrDirectory: null,
      })
      expect(watchWorkspace).toHaveBeenCalledWith(
        { rootPath: '/tmp/workspace', adrDirectory: null },
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      )

      queue.push({ kind: 'ael' })
      await expect(stream.next()).resolves.toEqual({
        value: { kind: 'ael' },
        done: false,
      })

      const pending = stream.next()
      await stream.return?.()
      await expect(pending).resolves.toMatchObject({ done: true })
      await vi.waitFor(() => {
        expect(closed).toBe(true)
      })
    } finally {
      serverPort.close()
      clientPort.close()
    }
  })
})
