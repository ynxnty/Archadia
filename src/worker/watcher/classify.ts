import { readdir, stat } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import type { WatchEventKind } from '@shared-contracts/domain'

export const ADR_DIRECTORY_CANDIDATES = [
  'docs/adr',
  'docs/adrs',
  'docs/decisions',
  'docs/architecture/decisions',
  'adr',
] as const

function toPosixPath(value: string): string {
  return value.split(sep).join('/').replace(/^\.\//, '').replace(/\/+$/, '')
}

function normalizeConfiguredAdrDirectory(rootPath: string, configured: string): string | null {
  const trimmed = configured.trim()
  if (trimmed.length === 0) {
    return null
  }
  const absolute = isAbsolute(trimmed) ? resolve(trimmed) : resolve(rootPath, trimmed)
  const rel = relative(rootPath, absolute)
  if (rel.length === 0 || rel.startsWith('..') || isAbsolute(rel)) {
    return null
  }
  return toPosixPath(rel)
}

async function isDirectory(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory()
  } catch {
    return false
  }
}

export async function resolveAdrDirectory(
  rootPath: string,
  configured: string | null | undefined,
): Promise<string | null> {
  if (configured !== null && configured !== undefined) {
    return normalizeConfiguredAdrDirectory(rootPath, configured)
  }

  for (const candidate of ADR_DIRECTORY_CANDIDATES) {
    if (await isDirectory(join(rootPath, ...candidate.split('/')))) {
      return candidate
    }
  }
  return null
}

export function classifyWatchEvent(
  rootPath: string,
  eventPath: string,
  adrDirectory: string | null,
): WatchEventKind | null {
  const rel = toPosixPath(relative(rootPath, eventPath))
  if (rel.length === 0 || rel === '..' || rel.startsWith('../') || isAbsolute(rel)) {
    return null
  }

  if (rel === '.git/HEAD') {
    return 'branch'
  }

  if (rel === '.ael' || rel.startsWith('.ael/')) {
    if (rel === '.ael/.gen' || rel.startsWith('.ael/.gen/')) {
      return null
    }
    return 'ael'
  }

  if (adrDirectory) {
    const normalized = toPosixPath(adrDirectory)
    if (rel === normalized || rel.startsWith(`${normalized}/`)) {
      return 'adr'
    }
  }

  return null
}

export async function buildIgnorePaths(
  rootPath: string,
  adrDirectory: string | null,
): Promise<string[]> {
  const relevantTopLevel = new Set(['.ael', '.git'])
  if (adrDirectory) {
    const topLevel = adrDirectory.split('/')[0]
    if (topLevel) {
      relevantTopLevel.add(topLevel)
    }
  }

  const ignore: string[] = []
  const entries = await readdir(rootPath, { withFileTypes: true })
  for (const entry of entries) {
    if (!relevantTopLevel.has(entry.name)) {
      ignore.push(join(rootPath, entry.name))
    }
  }

  ignore.push(join(rootPath, '.ael', '.gen'))

  try {
    const gitEntries = await readdir(join(rootPath, '.git'), { withFileTypes: true })
    for (const entry of gitEntries) {
      if (entry.name !== 'HEAD') {
        ignore.push(join(rootPath, '.git', entry.name))
      }
    }
  } catch {
    // A repository without `.git/` simply has no branch events to watch.
  }

  return ignore
}
