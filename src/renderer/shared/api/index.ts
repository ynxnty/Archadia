import { createORPCClient } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import { createTanstackQueryUtils } from '@orpc/tanstack-query'
import type { AppRpcClient } from '@shared-contracts/rpc'
import { ORPC_CLIENT_START_MESSAGE } from '@shared-contracts/rpc/transport'

export function createRendererRpcClient(): AppRpcClient {
  const { port1: clientPort, port2: serverPort } = new MessageChannel()

  window.postMessage(ORPC_CLIENT_START_MESSAGE, '*', [serverPort])

  const link = new RPCLink({ port: clientPort })
  clientPort.start()

  return createORPCClient<AppRpcClient>(link)
}

export const rpcClient = createRendererRpcClient()
export const orpc = createTanstackQueryUtils(rpcClient)
export {
  invalidateQueriesForWorkspaceEvent,
  type UseWorkspaceWatchResult,
  useWorkspaceWatch,
} from './workspace-watch'
