export interface GitHubRepository {
  owner: string
  name: string
}

const ALLOWED_GITHUB_PROTOCOLS = new Set(['https:', 'http:', 'ssh:', 'git:'])
const VALID_SEGMENT = /^[A-Za-z0-9_.-]+$/
const SCP_STYLE_ORIGIN = /^([^@/:]+)@([^:]+):(.+)$/

function parseGitHubPath(pathValue: string): GitHubRepository | null {
  const trimmed = pathValue.replace(/^\/+/, '').replace(/\/+$/, '')
  if (!trimmed) {
    return null
  }

  const segments = trimmed.split('/')
  if (segments.length !== 2) {
    return null
  }

  const [owner, rawName] = segments
  if (!owner || !rawName) {
    return null
  }

  const name = rawName.endsWith('.git') ? rawName.slice(0, -4) : rawName
  if (owner === '.' || owner === '..' || name === '.' || name === '..') {
    return null
  }
  if (!VALID_SEGMENT.test(owner) || !VALID_SEGMENT.test(name)) {
    return null
  }

  return { owner, name }
}

export function parseGitHubOrigin(originUrl: string | null | undefined): GitHubRepository | null {
  if (!originUrl) {
    return null
  }

  const trimmed = originUrl.trim()
  if (!trimmed) {
    return null
  }

  const scpMatch = SCP_STYLE_ORIGIN.exec(trimmed)
  if (scpMatch) {
    const [, , host, path] = scpMatch
    if (host?.toLowerCase() !== 'github.com') {
      return null
    }
    return parseGitHubPath(path ?? '')
  }

  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    return null
  }

  if (!ALLOWED_GITHUB_PROTOCOLS.has(url.protocol)) {
    return null
  }
  if (url.hostname.toLowerCase() !== 'github.com') {
    return null
  }

  return parseGitHubPath(url.pathname)
}
