import { createWorkerRpcHandler } from './handler'
import { createWorkerRouter } from './router'

const handler = createWorkerRpcHandler(createWorkerRouter())

process.parentPort.once('message', (event) => {
  const [port] = event.ports
  if (!port) {
    return
  }

  handler.upgrade(port, {})
  port.start()
})
