import { redactOsPaths, sanitizeErrorDetails } from '@shared-contracts/domain/errors'
import { describe, expect, it } from 'vitest'

describe('redactOsPaths', () => {
  it('redacts POSIX, Windows, UNC, home, file URL, and quoted paths', () => {
    const cases = [
      '/Users/alice/project/src/index.ts',
      '/home/alice/secret.txt',
      "'/Users/alice/My Documents/notes.md'",
      'C:\\Users\\alice\\project\\main.ts',
      '\\\\server\\share\\file.txt',
      'file:///Users/alice/project/index.html',
      '~/project/.env',
    ]

    for (const value of cases) {
      const sanitized = redactOsPaths(`failed: ${value} (code=ENOENT)`)
      expect(sanitized).not.toContain('alice')
      expect(sanitized).not.toContain('server\\share')
      expect(sanitized).toContain('[redacted-path]')
    }
  })

  it('keeps non-path text and URLs intact', () => {
    expect(redactOsPaths('The background worker is unavailable')).toBe(
      'The background worker is unavailable',
    )
    expect(redactOsPaths('See https://example.com/docs/adr for details')).toBe(
      'See https://example.com/docs/adr for details',
    )
  })
})

describe('sanitizeErrorDetails', () => {
  it('recursively sanitizes strings, arrays, and object keys without mutating input', () => {
    const input = {
      reason: 'ENOENT: /Users/alice/project/file.ts',
      nested: ['C:\\Users\\alice\\project\\file.ts', 42, null],
      '/Users/alice/project/key.ts': true,
    }

    const output = sanitizeErrorDetails(input)

    expect(output.reason).toContain('[redacted-path]')
    expect(output.reason).not.toContain('alice')
    expect(output.nested[0]).toContain('[redacted-path]')
    expect(output.nested[0]).not.toContain('alice')
    expect(output.nested[1]).toBe(42)
    expect(output.nested[2]).toBeNull()
    expect(Object.keys(output)).toContain('[redacted-path]')
    expect(input.reason).toContain('/Users/alice/project/file.ts')
  })

  it('handles cyclic objects', () => {
    const input: Record<string, unknown> = { message: '/Users/alice/file.ts' }
    input.self = input

    const output = sanitizeErrorDetails(input)

    expect(output.message).toBe('[redacted-path]')
    expect(output.self).toBe(input)
  })
})
