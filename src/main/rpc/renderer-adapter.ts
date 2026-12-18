import { ORPC_SERVER_START_CHANNEL } from '@shared-contracts/rpc/transport'
import { type IpcMainEvent, ipcMain } from 'electron'
import type { createMainRpcHandler } from './handler'

export function attachRendererRpc(handler: ReturnType<typeof createMainRpcHandler>): () => void {
  const listener = (event: IpcMainEvent): void => {
    const [serverPort] = event.ports
    if (!serverPort) {
      return
    }

    handler.upgrade(serverPort)
    serverPort.start()
  }

  ipcMain.on(ORPC_SERVER_START_CHANNEL, listener)

  return () => {
    ipcMain.removeListener(ORPC_SERVER_START_CHANNEL, listener)
  }
}
