import type { Session } from 'electron'

export interface ContentSecurityPolicyOptions {
  devServerUrl?: string | undefined
}

function resolveDevOrigins(devServerUrl: string | undefined):
  | {
      httpOrigin: string
      socketOrigin: string
    }
  | undefined {
  if (!devServerUrl) {
    return undefined
  }

  try {
    const url = new URL(devServerUrl)
    const socketProtocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    return {
      httpOrigin: url.origin,
      socketOrigin: `${socketProtocol}//${url.host}`,
    }
  } catch {
    return undefined
  }
}

export function createContentSecurityPolicy(options: ContentSecurityPolicyOptions = {}): string {
  const devOrigins = resolveDevOrigins(options.devServerUrl)
  const scriptSources = [
    "'self'",
    ...(devOrigins ? ["'unsafe-inline'", devOrigins.httpOrigin] : []),
  ]
  const styleSources = ["'self'", "'unsafe-inline'", ...(devOrigins ? [devOrigins.httpOrigin] : [])]
  const connectSources = [
    "'self'",
    ...(devOrigins ? [devOrigins.httpOrigin, devOrigins.socketOrigin] : []),
  ]

  return [
    "default-src 'self'",
    `script-src ${scriptSources.join(' ')}`,
    `style-src ${styleSources.join(' ')}`,
    "img-src 'self' data:",
    "font-src 'self' data:",
    `connect-src ${connectSources.join(' ')}`,
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; ')
}

export function applyContentSecurityPolicy(
  session: Session,
  options: ContentSecurityPolicyOptions = {},
): void {
  const policy = createContentSecurityPolicy(options)

  session.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [policy],
      },
    })
  })
}
