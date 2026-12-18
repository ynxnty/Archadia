import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { aelBinaryFileName, resolveAelBinaryPath } from './binary'
import { AelRunnerError } from './errors'

const tempDirectories: string[] = []

afterEach(() => {
  for (const directory of tempDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

function createTempDirectory(): string {
  const directory = realpathSync(mkdtempSync(join(tmpdir(), 'archadia-ael-binary-')))
  tempDirectories.push(directory)
  return directory
}

function createFile(path: string): void {
  mkdirSync(join(path, '..'), { recursive: true })
  writeFileSync(path, 'binary', 'utf8')
}

describe('resolveAelBinaryPath', () => {
  it('prefers the packaged extraResources location', () => {
    const root = createTempDirectory()
    const resourcesPath = join(root, 'resources')
    const packagedBinary = join(resourcesPath, 'ael', 'ael')
    createFile(packagedBinary)
    createFile(join(root, 'resources', 'ael', 'darwin-arm64', 'ael'))

    expect(
      resolveAelBinaryPath({
        resourcesPath,
        projectRoot: root,
        platform: 'darwin',
        arch: 'arm64',
      }),
    ).toBe(packagedBinary)
  })

  it('uses ael.exe for Windows and falls back to the development resources path', () => {
    const root = createTempDirectory()
    const developmentBinary = join(root, 'resources', 'ael', 'win32-x64', 'ael.exe')
    createFile(developmentBinary)

    expect(aelBinaryFileName('win32')).toBe('ael.exe')
    expect(
      resolveAelBinaryPath({
        resourcesPath: join(root, 'missing-resources'),
        projectRoot: root,
        platform: 'win32',
        arch: 'x64',
      }),
    ).toBe(developmentBinary)
  })

  it('throws a typed error when no bundled binary is present', () => {
    const root = createTempDirectory()

    expect(() =>
      resolveAelBinaryPath({
        resourcesPath: join(root, 'missing-resources'),
        projectRoot: root,
        platform: 'linux',
        arch: 'x64',
      }),
    ).toThrowError(AelRunnerError)
  })
})
