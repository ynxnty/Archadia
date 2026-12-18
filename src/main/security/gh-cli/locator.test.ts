import { win32 } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildGhExecutableCandidates, findGhExecutable } from './locator'

describe('gh CLI locator', () => {
  it('finds gh on PATH', async () => {
    const result = await findGhExecutable({
      platform: 'linux',
      env: { PATH: '/custom/bin:/usr/bin' },
      homeDirectory: '/home/alice',
      isExecutableFile: async (filePath) => filePath === '/custom/bin/gh',
    })

    expect(result).toBe('/custom/bin/gh')
  })

  it('falls back to common install locations when Finder launches with a minimal PATH', async () => {
    const candidates = buildGhExecutableCandidates({
      platform: 'darwin',
      env: { PATH: '/usr/bin:/bin:/usr/sbin:/sbin' },
      homeDirectory: '/Users/alice',
    })
    expect(candidates).toContain('/opt/homebrew/bin/gh')
    expect(candidates).toContain('/usr/local/bin/gh')
    expect(candidates).toContain('/Users/alice/.local/bin/gh')

    const result = await findGhExecutable({
      platform: 'darwin',
      env: { PATH: '/usr/bin:/bin:/usr/sbin:/sbin' },
      homeDirectory: '/Users/alice',
      isExecutableFile: async (filePath) => filePath === '/opt/homebrew/bin/gh',
    })

    expect(result).toBe('/opt/homebrew/bin/gh')
  })

  it('prefers PATH candidates over fallback locations', async () => {
    const result = await findGhExecutable({
      platform: 'darwin',
      env: { PATH: '/Users/alice/custom/bin' },
      homeDirectory: '/Users/alice',
      isExecutableFile: async (filePath) =>
        filePath === '/Users/alice/custom/bin/gh' || filePath === '/opt/homebrew/bin/gh',
    })

    expect(result).toBe('/Users/alice/custom/bin/gh')
  })

  it('finds Windows gh.exe from Path and standard installer locations', async () => {
    const localAppData = 'C:\\Users\\alice\\AppData\\Local'
    const expectedFallback = win32.join(localAppData, 'Programs', 'GitHub CLI', 'gh.exe')

    const result = await findGhExecutable({
      platform: 'win32',
      env: {
        Path: 'C:\\Windows\\System32',
        LOCALAPPDATA: localAppData,
      },
      homeDirectory: 'C:\\Users\\alice',
      isExecutableFile: async (filePath) => filePath === expectedFallback,
    })

    expect(result).toBe(expectedFallback)
  })

  it('returns null when gh is not installed', async () => {
    const result = await findGhExecutable({
      platform: 'linux',
      env: { PATH: '/usr/bin' },
      homeDirectory: '/home/alice',
      isExecutableFile: async () => false,
    })

    expect(result).toBeNull()
  })
})
