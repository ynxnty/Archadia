import { createORPCClient } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import type { WorkerRpcClient } from '@shared-contracts/rpc'
import type { MessagePortMain } from 'electron'

export function createWorkerRpcClient(port: MessagePortMain): WorkerRpcClient {
  const link = new RPCLink({ port })
  port.start()
  return createORPCClient<WorkerRpcClient>(link)
}
