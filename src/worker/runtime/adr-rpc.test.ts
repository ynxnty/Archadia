import { MessageChannel } from 'node:worker_threads'
import { createORPCClient } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import type { WorkerRpcClient } from '@shared-contracts/rpc'
import { describe, expect, it } from 'vitest'
import { createWorkerRpcHandler } from './handler'
import { createWorkerRouter } from './router'

describe('worker ADR RPC over MessagePort', () => {
  it('parses MADR documents through the worker contract', async () => {
    const { port1: serverPort, port2: clientPort } = new MessageChannel()
    const handler = createWorkerRpcHandler(createWorkerRouter())
    handler.upgrade(serverPort)
    serverPort.start()
    const link = new RPCLink({ port: clientPort })
    const client = createORPCClient<WorkerRpcClient>(link)
    clientPort.start()

    try {
      const [parsed] = await client.adr.parseDocuments({
        documents: [
          {
            fileName: '0001-test.md',
            content: `---
status: accepted
components: [renderer_fsd]
---
# Test decision

## Context

Context text.

## Decision

Decision text.

## Consequences

- Good, because it works.
- Bad, because it costs time.
`,
          },
        ],
      })

      expect(parsed).toMatchObject({
        title: 'Test decision',
        status: 'accepted',
        format: 'madr',
        parsed: true,
        components: ['renderer_fsd'],
        context: 'Context text.',
        decision: 'Decision text.',
        consequences: {
          positive: ['Good, because it works.'],
          tradeoffs: ['Bad, because it costs time.'],
        },
      })
    } finally {
      serverPort.close()
      clientPort.close()
    }
  })
})
