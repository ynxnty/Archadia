export const RPC_ERROR_CODES = {
  WORKER_UNAVAILABLE: 'WORKER_UNAVAILABLE',
  NOT_A_GIT_REPOSITORY: 'NOT_A_GIT_REPOSITORY',
  WORKSPACE_NOT_FOUND: 'WORKSPACE_NOT_FOUND',
  INVALID_ADR_DIRECTORY: 'INVALID_ADR_DIRECTORY',
  ADR_NOT_FOUND: 'ADR_NOT_FOUND',
  GITHUB_REQUEST_FAILED: 'GITHUB_REQUEST_FAILED',
  DISALLOWED_EXTERNAL_URL: 'DISALLOWED_EXTERNAL_URL',
} as const

export type RpcErrorCode = (typeof RPC_ERROR_CODES)[keyof typeof RPC_ERROR_CODES] | (string & {})

export interface RpcErrorPayload {
  code: RpcErrorCode
  status: number
  message: string
  data?: unknown
}

export const REDACTED_PATH = '[redacted-path]'

const QUOTED_PATH_PATTERN =
  /(["'`])((?:\/(?:[^"'`\r\n])+)|(?:[A-Za-z]:[\\/][^"'`\r\n]+)|(?:\\\\[^"'`\r\n]+))\1/g
const FILE_URL_PATTERN = /file:\/\/\/?[^\s"'<>]+/g
const WINDOWS_DRIVE_PATH_PATTERN = /\b[A-Za-z]:[\\/][^\s"'<>|]*/g
const UNC_PATH_PATTERN = /\\\\[^\s"'<>|]+/g
const POSIX_PATH_PATTERN = /(?<![\w:./])\/(?:[^\s"'<>|:,;]+\/)+[^\s"'<>|:,;]*/g
const HOME_PATH_PATTERN = /~\/[^\s"'<>|]+/g

export function redactOsPaths(text: string): string {
  return text
    .replace(QUOTED_PATH_PATTERN, (_match, quote: string) => `${quote}${REDACTED_PATH}${quote}`)
    .replace(FILE_URL_PATTERN, REDACTED_PATH)
    .replace(WINDOWS_DRIVE_PATH_PATTERN, REDACTED_PATH)
    .replace(UNC_PATH_PATTERN, REDACTED_PATH)
    .replace(POSIX_PATH_PATTERN, REDACTED_PATH)
    .replace(HOME_PATH_PATTERN, REDACTED_PATH)
}

export function sanitizeErrorDetails<T>(value: T, seen = new WeakSet<object>()): T {
  if (typeof value === 'string') {
    return redactOsPaths(value) as T
  }

  if (Array.isArray(value)) {
    if (seen.has(value)) {
      return value as T
    }
    seen.add(value)
    return value.map((item) => sanitizeErrorDetails(item, seen)) as T
  }

  if (value !== null && typeof value === 'object') {
    if (seen.has(value)) {
      return value as T
    }
    seen.add(value)
    const sanitized: Record<string, unknown> = {}
    for (const [key, entry] of Object.entries(value)) {
      sanitized[redactOsPaths(key)] = sanitizeErrorDetails(entry, seen)
    }
    return sanitized as T
  }

  return value
}
