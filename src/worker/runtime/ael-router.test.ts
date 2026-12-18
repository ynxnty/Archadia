import { MessageChannel } from 'node:worker_threads'
import { createORPCClient } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import type { WorkerRpcClient } from '@shared-contracts/rpc'
import { describe, expect, it } from 'vitest'
import type { AelRunner } from '../ael-runner'
import { createWorkerRpcHandler } from './handler'
import { createWorkerRouter } from './router'

function createStubRunner(version: () => Promise<string>): AelRunner {
  return {
    run: () => Promise.reject(new Error('run is not used in this test')),
    runJson: () => Promise.reject(new Error('runJson is not used in this test')),
    version,
  }
}

describe('worker AEL RPC over MessagePort', () => {
  it('runs ael --version through the AEL runner', async () => {
    const { port1: serverPort, port2: clientPort } = new MessageChannel()
    const handler = createWorkerRpcHandler(
      createWorkerRouter({ aelRunner: createStubRunner(async () => '0.3.0') }),
    )
    handler.upgrade(serverPort)
    serverPort.start()

    const link = new RPCLink({ port: clientPort })
    const client = createORPCClient<WorkerRpcClient>(link)
    clientPort.start()

    try {
      await expect(client.ael.version()).resolves.toBe('0.3.0')
    } finally {
      serverPort.close()
      clientPort.close()
    }
  })
})
