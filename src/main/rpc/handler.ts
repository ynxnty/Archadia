import { type AnyRouter, onError } from '@orpc/server'
import { RPCHandler } from '@orpc/server/message-port'
import { sanitizeErrorsInterceptor } from './sanitize-error'

export function createMainRpcHandler(router: AnyRouter) {
  return new RPCHandler(router, {
    interceptors: [
      sanitizeErrorsInterceptor,
      onError((error) => {
        console.error('[archadia-rpc]', error)
      }),
    ],
  })
}
