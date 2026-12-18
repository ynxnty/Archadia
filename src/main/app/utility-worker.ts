import type { WorkerRpcClient } from '@shared-contracts/rpc'
import { ORPC_WORKER_PORT_MESSAGE } from '@shared-contracts/rpc/transport'
import { MessageChannelMain, type UtilityProcess, utilityProcess } from 'electron'
import { createWorkerRpcClient } from '../rpc/worker-adapter'

export interface UtilityWorkerConnection {
  readonly process: UtilityProcess
  readonly client: WorkerRpcClient
  dispose: () => void
}

export function startUtilityWorker(modulePath: string): UtilityWorkerConnection {
  const { port1, port2 } = new MessageChannelMain()
  const child = utilityProcess.fork(modulePath)

  child.postMessage({ type: ORPC_WORKER_PORT_MESSAGE }, [port2])

  const client = createWorkerRpcClient(port1)

  return {
    process: child,
    client,
    dispose: () => {
      port1.close()
      child.kill()
    },
  }
}
