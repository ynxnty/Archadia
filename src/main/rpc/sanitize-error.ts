import { ORPCError } from '@orpc/client'
import { redactOsPaths, sanitizeErrorDetails } from '@shared-contracts/domain'

export function sanitizeORPCError(error: ORPCError<string, unknown>): ORPCError<string, unknown> {
  const message = redactOsPaths(error.message)
  const data = error.data === undefined ? undefined : sanitizeErrorDetails(error.data)

  return new ORPCError<string, unknown>(error.code, {
    defined: error.defined,
    status: error.status,
    message,
    data,
  })
}

export async function sanitizeErrorsInterceptor<T>(options: {
  next: () => Promise<T>
}): Promise<T> {
  try {
    return await options.next()
  } catch (error) {
    if (error instanceof ORPCError) {
      throw sanitizeORPCError(error as ORPCError<string, unknown>)
    }
    throw error
  }
}
