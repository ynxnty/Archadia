import net from 'node:net'
import { MessageChannel } from 'node:worker_threads'
import { createORPCClient, isDefinedError, ORPCError } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import { type ContractRouterClient, oc } from '@orpc/contract'
import { type AnyRouter, implement } from '@orpc/server'
import type { AppRpcClient } from '@shared-contracts/rpc'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { createMainRpcHandler } from './handler'
import { createMainRouter } from './router'

function connect<TClient = unknown>(router: AnyRouter) {
  const { port1: serverPort, port2: clientPort } = new MessageChannel()
  const handler = createMainRpcHandler(router)
  handler.upgrade(serverPort)
  serverPort.start()

  const link = new RPCLink({ port: clientPort })
  const client = createORPCClient(link) as unknown as TClient
  clientPort.start()

  return {
    client,
    close: () => {
      serverPort.close()
      clientPort.close()
    },
  }
}

describe('app RPC over MessagePort', () => {
  it('calls app.version and returns the injected version', async () => {
    const connection = connect<AppRpcClient>(createMainRouter({ getVersion: () => '9.9.9' }))

    try {
      await expect(connection.client.app.version()).resolves.toBe('9.9.9')
      await expect(connection.client.app.version({})).resolves.toBe('9.9.9')
    } finally {
      connection.close()
    }
  })

  it('rejects invalid input with a typed BAD_REQUEST error from Zod', async () => {
    const connection = connect<AppRpcClient>(createMainRouter({ getVersion: () => '1.0.0' }))

    try {
      const error = await connection.client.app
        .version({ unexpected: 'value' } as never)
        .catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(ORPCError)
      expect(error).toMatchObject({ code: 'BAD_REQUEST', message: 'Input validation failed' })
      const issues = (error as ORPCError<string, { issues?: unknown[] }>).data?.issues
      expect(Array.isArray(issues)).toBe(true)
      expect(issues?.length ?? 0).toBeGreaterThan(0)
    } finally {
      connection.close()
    }
  })

  it('rejects invalid output with Zod before returning it to the renderer', async () => {
    const connection = connect<AppRpcClient>(createMainRouter({ getVersion: () => '' }))

    try {
      await expect(connection.client.app.version()).rejects.toMatchObject({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Output validation failed',
      })
    } finally {
      connection.close()
    }
  })

  it('removes OS paths from typed errors before they reach the renderer', async () => {
    const contract = {
      boom: oc
        .errors({
          WORKER_UNAVAILABLE: {
            data: z.object({ reason: z.string() }),
          },
        })
        .output(z.string()),
    }
    const os = implement(contract)
    const router = os.router({
      boom: os.boom.handler(({ errors }) => {
        throw errors.WORKER_UNAVAILABLE({
          message: 'Cannot read /Users/alice/project/secret.txt',
          data: { reason: 'Failed at C:\\Users\\alice\\project\\file.ts' },
        })
      }),
    })
    const connection = connect<ContractRouterClient<typeof contract>>(router)

    try {
      const error = await connection.client.boom().catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(ORPCError)
      expect(isDefinedError(error)).toBe(true)
      expect(error).toMatchObject({ code: 'WORKER_UNAVAILABLE' })
      expect((error as Error).message).not.toContain('alice')
      expect((error as Error).message).not.toContain('/Users')
      expect((error as Error).message).toContain('[redacted-path]')
      const data = (error as ORPCError<string, { reason: string }>).data
      expect(data.reason).not.toContain('C:\\Users')
      expect(data.reason).toContain('[redacted-path]')
    } finally {
      connection.close()
    }
  })

  it('hides unexpected error messages and never opens a local TCP port', async () => {
    const plain = implement({
      fail: oc.output(z.string()),
    })
    const router = plain.router({
      fail: plain.fail.handler(() => {
        throw new Error('ENOENT: /Users/alice/project/missing.txt')
      }),
    })
    const listenSpy = vi.spyOn(net.Server.prototype, 'listen')
    const connection = connect<{ fail: () => Promise<string> }>(router)

    try {
      const error = await connection.client.fail().catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(ORPCError)
      expect(error).toMatchObject({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Internal server error',
      })
      expect((error as Error).message).not.toContain('alice')
      expect(listenSpy).not.toHaveBeenCalled()
    } finally {
      listenSpy.mockRestore()
      connection.close()
    }
  })
})
