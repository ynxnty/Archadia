import { ORPCError } from '@orpc/client'
import { type AnyRouter, onError } from '@orpc/server'
import { RPCHandler } from '@orpc/server/message-port'
import { redactOsPaths, sanitizeErrorDetails } from '@shared-contracts/domain'

async function sanitizeErrorsInterceptor<T>(options: { next: () => Promise<T> }): Promise<T> {
  try {
    return await options.next()
  } catch (error) {
    if (error instanceof ORPCError) {
      const typedError = error as ORPCError<string, unknown>
      const data = typedError.data === undefined ? undefined : sanitizeErrorDetails(typedError.data)
      throw new ORPCError<string, unknown>(typedError.code, {
        defined: typedError.defined,
        status: typedError.status,
        message: redactOsPaths(typedError.message),
        data,
      })
    }
    throw error
  }
}

export function createWorkerRpcHandler(router: AnyRouter) {
  return new RPCHandler(router, {
    interceptors: [
      sanitizeErrorsInterceptor,
      onError((error) => {
        console.error('[archadia-worker-rpc]', error)
      }),
    ],
  })
}
