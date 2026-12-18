import { describe, expect, it, vi } from 'vitest'
import {
  createExternalLinkOpener,
  DisallowedExternalUrlError,
  validateGithubExternalUrl,
} from './external-links'

describe('github external URL validation', () => {
  it('allows https github.com URLs and normalizes them', () => {
    expect(validateGithubExternalUrl('https://github.com/ynxnty/Archadia/pull/91')).toBe(
      'https://github.com/ynxnty/Archadia/pull/91',
    )
    expect(
      validateGithubExternalUrl('https://github.com/ynxnty/Archadia/pull/91/files?w=1#diff-abc'),
    ).toBe('https://github.com/ynxnty/Archadia/pull/91/files?w=1#diff-abc')
    expect(validateGithubExternalUrl('  https://github.com  ')).toBe('https://github.com/')
  })

  it.each([
    'https://github.com.evil.example/ynxnty/Archadia',
    'https://sub.github.com/ynxnty/Archadia',
    'https://evil.example/github.com',
    'https://github.com@evil.example/ynxnty/Archadia',
    'https://user:pass@github.com/ynxnty/Archadia',
    'https://github.com:444/ynxnty/Archadia',
    'http://github.com/ynxnty/Archadia',
    'javascript:alert(1)',
    'file:///etc/passwd',
    'github.com/ynxnty/Archadia',
  ])('rejects %s', (url) => {
    expect(() => validateGithubExternalUrl(url)).toThrow(DisallowedExternalUrlError)
    try {
      validateGithubExternalUrl(url)
    } catch (error) {
      expect(error).toMatchObject({ name: 'DisallowedExternalUrlError' })
    }
  })

  it('reports invalid URLs separately from non-github hosts', () => {
    expect(() => validateGithubExternalUrl('not a url')).toThrowError(
      expect.objectContaining({ reason: 'invalid-url' }),
    )
    expect(() => validateGithubExternalUrl('https://example.com')).toThrowError(
      expect.objectContaining({ reason: 'not-github-com' }),
    )
  })
})

describe('external link opener', () => {
  it('opens only validated github.com URLs', async () => {
    const openExternal = vi.fn(async () => undefined)
    const opener = createExternalLinkOpener({ openExternal })

    await expect(opener.openUrl('https://github.com/ynxnty/Archadia/issues/55')).resolves.toEqual({
      url: 'https://github.com/ynxnty/Archadia/issues/55',
      opened: true,
    })
    expect(openExternal).toHaveBeenCalledWith('https://github.com/ynxnty/Archadia/issues/55')

    openExternal.mockClear()
    await expect(opener.openUrl('https://example.com/phishing')).rejects.toBeInstanceOf(
      DisallowedExternalUrlError,
    )
    expect(openExternal).not.toHaveBeenCalled()
  })
})
