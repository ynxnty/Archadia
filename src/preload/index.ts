import {
  ORPC_CLIENT_START_MESSAGE,
  ORPC_SERVER_START_CHANNEL,
} from '@shared-contracts/rpc/transport'
import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('archadia', Object.freeze({}))

window.addEventListener('message', (event) => {
  if (event.data !== ORPC_CLIENT_START_MESSAGE) {
    return
  }

  const [serverPort] = event.ports
  if (!serverPort) {
    return
  }

  ipcRenderer.postMessage(ORPC_SERVER_START_CHANNEL, null, [serverPort])
})
