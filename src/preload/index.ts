import { contextBridge } from 'electron'

contextBridge.exposeInMainWorld('archadia', Object.freeze({}))
