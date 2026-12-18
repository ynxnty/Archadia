import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { AelRunnerError } from './errors'

export interface AelBinaryResolutionOptions {
  readonly platform?: NodeJS.Platform
  readonly arch?: string
  readonly resourcesPath?: string | undefined
  readonly projectRoot?: string | undefined
  readonly exists?: (path: string) => boolean
}

function electronResourcesPath(): string | undefined {
  const value = (process as NodeJS.Process & { resourcesPath?: unknown }).resourcesPath
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

export function aelBinaryFileName(platform: NodeJS.Platform = process.platform): string {
  return platform === 'win32' ? 'ael.exe' : 'ael'
}

export function resolveAelBinaryPath(options: AelBinaryResolutionOptions = {}): string {
  const platform = options.platform ?? process.platform
  const arch = options.arch ?? process.arch
  const fileName = aelBinaryFileName(platform)
  const exists = options.exists ?? existsSync
  const resourcesPath = options.resourcesPath ?? electronResourcesPath()

  if (resourcesPath) {
    const packagedPath = join(resourcesPath, 'ael', fileName)
    if (exists(packagedPath)) {
      return packagedPath
    }
  }

  const projectRoot = options.projectRoot ?? process.cwd()
  const developmentPath = join(projectRoot, 'resources', 'ael', `${platform}-${arch}`, fileName)
  if (exists(developmentPath)) {
    return developmentPath
  }

  throw new AelRunnerError('AEL_BINARY_NOT_FOUND', 'The bundled AEL CLI binary could not be found')
}
