import { constants } from 'node:fs'
import { access, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { posix, win32 } from 'node:path'

export interface GhCliLocatorOptions {
  env?: NodeJS.ProcessEnv
  platform?: NodeJS.Platform
  homeDirectory?: string
  isExecutableFile?: (filePath: string) => Promise<boolean>
}

async function defaultIsExecutableFile(filePath: string): Promise<boolean> {
  try {
    const info = await stat(filePath)
    if (!info.isFile()) {
      return false
    }
    await access(filePath, constants.X_OK)
    return true
  } catch {
    return false
  }
}

function readPathEnvironment(env: NodeJS.ProcessEnv, platform: NodeJS.Platform): string {
  if (platform === 'win32') {
    return env.Path ?? env.PATH ?? ''
  }
  return env.PATH ?? ''
}

export function buildGhExecutableCandidates(options: GhCliLocatorOptions = {}): string[] {
  const env = options.env ?? process.env
  const platform = options.platform ?? process.platform
  const home = options.homeDirectory ?? env.HOME ?? env.USERPROFILE ?? homedir()
  const pathApi = platform === 'win32' ? win32 : posix
  const delimiter = platform === 'win32' ? ';' : ':'
  const executableName = platform === 'win32' ? 'gh.exe' : 'gh'

  const candidates: string[] = []
  const addCandidate = (candidate: string) => {
    if (candidate.length > 0 && !candidates.includes(candidate)) {
      candidates.push(candidate)
    }
  }

  for (const directory of readPathEnvironment(env, platform).split(delimiter)) {
    if (directory.trim().length > 0) {
      addCandidate(pathApi.join(directory.trim(), executableName))
    }
  }

  if (platform === 'darwin') {
    addCandidate('/opt/homebrew/bin/gh')
    addCandidate('/usr/local/bin/gh')
    addCandidate('/opt/local/bin/gh')
    addCandidate('/usr/bin/gh')
    addCandidate(pathApi.join(home, '.local', 'bin', 'gh'))
    addCandidate(pathApi.join(home, 'bin', 'gh'))
  } else if (platform === 'win32') {
    const localAppData = env.LOCALAPPDATA ?? pathApi.join(home, 'AppData', 'Local')
    const programFiles = env.ProgramFiles ?? env.PROGRAMFILES ?? 'C:\\Program Files'
    const programFilesX86 = env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)'
    addCandidate(pathApi.join(localAppData, 'Programs', 'GitHub CLI', 'gh.exe'))
    addCandidate(pathApi.join(programFiles, 'GitHub CLI', 'gh.exe'))
    addCandidate(pathApi.join(programFilesX86, 'GitHub CLI', 'gh.exe'))
    addCandidate(pathApi.join(home, 'scoop', 'shims', 'gh.exe'))
    addCandidate(pathApi.join(home, '.local', 'bin', 'gh.exe'))
  } else {
    addCandidate('/usr/local/bin/gh')
    addCandidate('/usr/bin/gh')
    addCandidate('/snap/bin/gh')
    addCandidate('/home/linuxbrew/.linuxbrew/bin/gh')
    addCandidate(pathApi.join(home, '.local', 'bin', 'gh'))
    addCandidate(pathApi.join(home, 'bin', 'gh'))
  }

  return candidates
}

export async function findGhExecutable(options: GhCliLocatorOptions = {}): Promise<string | null> {
  const isExecutableFile = options.isExecutableFile ?? defaultIsExecutableFile
  for (const candidate of buildGhExecutableCandidates(options)) {
    if (await isExecutableFile(candidate)) {
      return candidate
    }
  }
  return null
}
