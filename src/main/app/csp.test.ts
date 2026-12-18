import type { Session } from 'electron'
import { describe, expect, it, vi } from 'vitest'
import { applyContentSecurityPolicy, createContentSecurityPolicy } from './csp'

describe('createContentSecurityPolicy', () => {
  it('uses a strict production policy without inline scripts or network origins', () => {
    const policy = createContentSecurityPolicy()

    expect(policy).toContain("default-src 'self'")
    expect(policy).toContain("script-src 'self'")
    expect(policy).toContain("object-src 'none'")
    expect(policy).toContain("base-uri 'none'")
    expect(policy).toContain("frame-ancestors 'none'")
    expect(policy).not.toContain('unsafe-eval')
    expect(policy).not.toContain('http://')
    expect(policy).not.toContain('ws://')
    expect(policy).not.toContain('*')
  })

  it('allows the dev server origin and websocket only in development', () => {
    const policy = createContentSecurityPolicy({
      devServerUrl: 'http://localhost:5173',
    })

    expect(policy).toContain("script-src 'self' 'unsafe-inline' http://localhost:5173")
    expect(policy).toContain("connect-src 'self' http://localhost:5173 ws://localhost:5173")
  })

  it('ignores an invalid dev server URL', () => {
    expect(createContentSecurityPolicy({ devServerUrl: 'not a url' })).toBe(
      createContentSecurityPolicy(),
    )
  })
})

describe('applyContentSecurityPolicy', () => {
  it('adds Content-Security-Policy to responses', () => {
    let registered:
      | ((
          details: { responseHeaders?: Record<string, string[]> },
          callback: (response: { responseHeaders: Record<string, string[]> }) => void,
        ) => void)
      | undefined
    const fakeSession = {
      webRequest: {
        onHeadersReceived: vi.fn((listener) => {
          registered = listener
        }),
      },
    } as unknown as Session

    applyContentSecurityPolicy(fakeSession)
    expect(registered).toBeDefined()

    let responseHeaders: Record<string, string[]> | undefined
    registered?.({ responseHeaders: { 'x-test': ['ok'] } }, (response) => {
      responseHeaders = response.responseHeaders
    })

    expect(responseHeaders?.['x-test']).toEqual(['ok'])
    expect(responseHeaders?.['Content-Security-Policy']).toEqual([createContentSecurityPolicy()])
  })
})
