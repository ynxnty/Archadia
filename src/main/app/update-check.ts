import type { UpdateCheckResult, UpdateCheckStatus } from '@shared-contracts/domain'
import { z } from 'zod'

export const UPDATE_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000
export const UPDATE_CHECK_TIMEOUT_MS = 10_000
export const ARCHADIA_REPOSITORY = 'ynxnty/Archadia'

const LATEST_RELEASE_URL = `https://api.github.com/repos/${ARCHADIA_REPOSITORY}/releases/latest`

const githubReleaseSchema = z.object({
  tag_name: z.string().min(1),
  html_url: z.string().min(1),
})

interface Semver {
  major: number
  minor: number
  patch: number
  prerelease: string[]
}

const SEMVER_PATTERN = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/i

export interface UpdateService {
  check: (options?: { force?: boolean }) => Promise<UpdateCheckResult>
}

export interface UpdateServiceDependencies {
  currentVersion: string
  fetch?: typeof fetch
  now?: () => Date
  checkIntervalMs?: number
}

export function parseSemver(value: string): Semver | null {
  const match = SEMVER_PATTERN.exec(value.trim())
  if (!match) {
    return null
  }

  const [, major, minor, patch, prerelease] = match
  if (!major || !minor || !patch) {
    return null
  }

  return {
    major: Number(major),
    minor: Number(minor),
    patch: Number(patch),
    prerelease: prerelease ? prerelease.split('.') : [],
  }
}

export function compareSemver(left: Semver, right: Semver): number {
  for (const part of ['major', 'minor', 'patch'] as const) {
    if (left[part] !== right[part]) {
      return left[part] > right[part] ? 1 : -1
    }
  }

  if (left.prerelease.length === 0 && right.prerelease.length === 0) {
    return 0
  }
  if (left.prerelease.length === 0) {
    return 1
  }
  if (right.prerelease.length === 0) {
    return -1
  }

  const maxLength = Math.max(left.prerelease.length, right.prerelease.length)
  for (let index = 0; index < maxLength; index += 1) {
    const leftPart = left.prerelease[index]
    const rightPart = right.prerelease[index]
    if (leftPart === undefined) {
      return -1
    }
    if (rightPart === undefined) {
      return 1
    }
    if (leftPart === rightPart) {
      continue
    }

    const leftNumeric = /^\d+$/.test(leftPart)
    const rightNumeric = /^\d+$/.test(rightPart)
    if (leftNumeric && rightNumeric) {
      return Number(leftPart) > Number(rightPart) ? 1 : -1
    }
    if (leftNumeric !== rightNumeric) {
      return leftNumeric ? -1 : 1
    }
    return leftPart > rightPart ? 1 : -1
  }

  return 0
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

function normalizeVersion(tagName: string): string {
  return tagName.trim().replace(/^v/i, '')
}

export function createUpdateService(dependencies: UpdateServiceDependencies): UpdateService {
  const fetchImpl = dependencies.fetch ?? fetch
  const now = dependencies.now ?? (() => new Date())
  const checkIntervalMs = dependencies.checkIntervalMs ?? UPDATE_CHECK_INTERVAL_MS
  const currentVersion = dependencies.currentVersion

  let cachedResult: UpdateCheckResult | null = null
  let inFlight: Promise<UpdateCheckResult> | null = null

  const isFresh = (result: UpdateCheckResult): boolean => {
    const checkedAtMs = Date.parse(result.checkedAt)
    if (Number.isNaN(checkedAtMs)) {
      return false
    }
    return now().getTime() - checkedAtMs < checkIntervalMs
  }

  const failedResult = (checkedAt: string): UpdateCheckResult => ({
    status: 'check-failed',
    currentVersion,
    latestVersion: null,
    releaseUrl: null,
    checkedAt,
  })

  const performCheck = async (): Promise<UpdateCheckResult> => {
    const checkedAt = now().toISOString()

    try {
      const response = await fetchImpl(LATEST_RELEASE_URL, {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': `Archadia/${currentVersion}`,
          'X-GitHub-Api-Version': '2022-11-28',
        },
        signal: AbortSignal.timeout(UPDATE_CHECK_TIMEOUT_MS),
      })
      if (!response.ok) {
        throw new Error(`GitHub Releases request failed with ${response.status}`)
      }

      const release = githubReleaseSchema.parse(await response.json())
      const latest = parseSemver(release.tag_name)
      const current = parseSemver(currentVersion)
      if (!latest || !current || !isHttpsUrl(release.html_url)) {
        throw new Error('GitHub Releases response is malformed')
      }

      const status: UpdateCheckStatus =
        compareSemver(latest, current) > 0 ? 'update-available' : 'up-to-date'

      return {
        status,
        currentVersion,
        latestVersion: normalizeVersion(release.tag_name),
        releaseUrl: release.html_url,
        checkedAt,
      }
    } catch {
      return failedResult(checkedAt)
    }
  }

  const check = async (options: { force?: boolean } = {}): Promise<UpdateCheckResult> => {
    if (!options.force && cachedResult && isFresh(cachedResult)) {
      return cachedResult
    }
    if (inFlight) {
      return inFlight
    }

    inFlight = performCheck().then((result) => {
      cachedResult = result
      return result
    })

    try {
      return await inFlight
    } finally {
      inFlight = null
    }
  }

  return { check }
}
