import { MessageChannel } from 'node:worker_threads'
import { createORPCClient } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import type { WorkerRpcClient } from '@shared-contracts/rpc'
import { describe, expect, it } from 'vitest'
import { createWorkerRpcHandler } from './handler'
import { createWorkerRouter } from './router'

describe('worker RPC over MessagePort', () => {
  it('serves runtime.ping without a local TCP port', async () => {
    const { port1: serverPort, port2: clientPort } = new MessageChannel()
    const handler = createWorkerRpcHandler(createWorkerRouter())
    handler.upgrade(serverPort)
    serverPort.start()

    const link = new RPCLink({ port: clientPort })
    const client = createORPCClient<WorkerRpcClient>(link)
    clientPort.start()

    try {
      await expect(client.runtime.ping()).resolves.toEqual({ ok: true })
    } finally {
      serverPort.close()
      clientPort.close()
    }
  })
})
