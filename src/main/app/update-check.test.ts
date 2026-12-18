import { describe, expect, it, vi } from 'vitest'
import {
  ARCHADIA_REPOSITORY,
  compareSemver,
  createUpdateService,
  parseSemver,
  UPDATE_CHECK_TIMEOUT_MS,
} from './update-check'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function releaseResponse(
  tagName: string,
  htmlUrl = `https://github.com/${ARCHADIA_REPOSITORY}/releases/tag/${tagName}`,
): Response {
  return jsonResponse({ tag_name: tagName, html_url: htmlUrl })
}

describe('semver comparison', () => {
  it('parses versions with optional v prefix, prerelease, and build metadata', () => {
    expect(parseSemver('v1.2.3')).toEqual({
      major: 1,
      minor: 2,
      patch: 3,
      prerelease: [],
    })
    expect(parseSemver('1.0.0-beta.2+build.5')).toEqual({
      major: 1,
      minor: 0,
      patch: 0,
      prerelease: ['beta', '2'],
    })
    expect(parseSemver('not-a-version')).toBeNull()
  })

  it('compares major, minor, patch, and prerelease identifiers', () => {
    const result = (left: string, right: string) => {
      const parsedLeft = parseSemver(left)
      const parsedRight = parseSemver(right)
      if (!parsedLeft || !parsedRight) {
        throw new Error('Invalid test version')
      }
      return compareSemver(parsedLeft, parsedRight)
    }

    expect(result('1.0.0', '0.9.9')).toBe(1)
    expect(result('1.0.0', '1.0.0')).toBe(0)
    expect(result('1.0.0-beta.1', '1.0.0')).toBe(-1)
    expect(result('1.0.0-beta.2', '1.0.0-beta.10')).toBe(-1)
    expect(result('1.0.0-beta', '1.0.0-alpha')).toBe(1)
  })
})

describe('update service', () => {
  it('reports an update when the latest GitHub release is newer', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => releaseResponse('v1.4.0'))
    const service = createUpdateService({
      currentVersion: '1.3.0',
      fetch: fetchMock,
      now: () => new Date('2026-12-18T00:00:00.000Z'),
    })

    const result = await service.check()

    expect(result).toEqual({
      status: 'update-available',
      currentVersion: '1.3.0',
      latestVersion: '1.4.0',
      releaseUrl: 'https://github.com/ynxnty/Archadia/releases/tag/v1.4.0',
      checkedAt: '2026-12-18T00:00:00.000Z',
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(
      `https://api.github.com/repos/${ARCHADIA_REPOSITORY}/releases/latest`,
      expect.objectContaining({
        headers: expect.objectContaining({
          Accept: 'application/vnd.github+json',
          'User-Agent': 'Archadia/1.3.0',
        }),
        signal: expect.any(AbortSignal),
      }),
    )
  })

  it('reports up to date when the latest release equals or predates the current version', async () => {
    const sameVersion = createUpdateService({
      currentVersion: '1.4.0',
      fetch: vi.fn<typeof fetch>(async () => releaseResponse('v1.4.0')),
    })
    const olderVersion = createUpdateService({
      currentVersion: '1.4.0',
      fetch: vi.fn<typeof fetch>(async () => releaseResponse('v1.3.0')),
    })

    await expect(sameVersion.check()).resolves.toMatchObject({
      status: 'up-to-date',
      currentVersion: '1.4.0',
      latestVersion: '1.4.0',
      releaseUrl: 'https://github.com/ynxnty/Archadia/releases/tag/v1.4.0',
    })
    await expect(olderVersion.check()).resolves.toMatchObject({
      status: 'up-to-date',
      latestVersion: '1.3.0',
    })
  })

  it('treats a prerelease as older than the matching stable version', async () => {
    const service = createUpdateService({
      currentVersion: '1.4.0-beta.1',
      fetch: vi.fn<typeof fetch>(async () => releaseResponse('v1.4.0')),
    })

    await expect(service.check()).resolves.toMatchObject({
      status: 'update-available',
      latestVersion: '1.4.0',
    })
  })

  it('returns a failed result instead of throwing when the API request fails', async () => {
    const failingRequest = createUpdateService({
      currentVersion: '1.0.0',
      fetch: vi.fn<typeof fetch>(async () => new Response(null, { status: 503 })),
      now: () => new Date('2026-12-18T00:00:00.000Z'),
    })
    const networkError = createUpdateService({
      currentVersion: '1.0.0',
      fetch: vi.fn<typeof fetch>(async () => {
        throw new Error('offline')
      }),
      now: () => new Date('2026-12-18T00:00:00.000Z'),
    })

    const expected = {
      status: 'check-failed',
      currentVersion: '1.0.0',
      latestVersion: null,
      releaseUrl: null,
      checkedAt: '2026-12-18T00:00:00.000Z',
    }
    await expect(failingRequest.check()).resolves.toEqual(expected)
    await expect(networkError.check()).resolves.toEqual(expected)
  })

  it('returns a failed result when the release payload is malformed or uses a non-HTTPS URL', async () => {
    const malformedTag = createUpdateService({
      currentVersion: '1.0.0',
      fetch: vi.fn<typeof fetch>(async () => releaseResponse('latest')),
    })
    const malformedUrl = createUpdateService({
      currentVersion: '1.0.0',
      fetch: vi.fn<typeof fetch>(async () =>
        releaseResponse('v2.0.0', 'http://github.com/ynxnty/Archadia/releases/tag/v2.0.0'),
      ),
    })

    await expect(malformedTag.check()).resolves.toMatchObject({ status: 'check-failed' })
    await expect(malformedUrl.check()).resolves.toMatchObject({ status: 'check-failed' })
  })

  it('reuses the cached result within 24 hours and refreshes it when forced or expired', async () => {
    let currentTime = new Date('2026-12-18T00:00:00.000Z')
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementationOnce(async () => releaseResponse('v1.4.0'))
      .mockImplementationOnce(async () => releaseResponse('v1.5.0'))
    const service = createUpdateService({
      currentVersion: '1.3.0',
      fetch: fetchMock,
      now: () => currentTime,
    })

    await expect(service.check()).resolves.toMatchObject({
      status: 'update-available',
      latestVersion: '1.4.0',
    })
    currentTime = new Date('2026-12-18T23:59:59.000Z')
    await expect(service.check()).resolves.toMatchObject({ latestVersion: '1.4.0' })
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await expect(service.check({ force: true })).resolves.toMatchObject({ latestVersion: '1.5.0' })
    expect(fetchMock).toHaveBeenCalledTimes(2)

    currentTime = new Date('2026-12-19T23:59:59.000Z')
    fetchMock.mockImplementationOnce(async () => releaseResponse('v1.5.0'))
    await service.check()
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('coalesces concurrent checks into one API request', async () => {
    let resolveResponse: ((response: Response) => void) | undefined
    const fetchMock = vi.fn<typeof fetch>(
      () =>
        new Promise<Response>((resolve) => {
          resolveResponse = resolve
        }),
    )
    const service = createUpdateService({
      currentVersion: '1.0.0',
      fetch: fetchMock,
    })

    const first = service.check()
    const second = service.check()
    resolveResponse?.(releaseResponse('v2.0.0'))

    await expect(Promise.all([first, second])).resolves.toEqual([
      expect.objectContaining({ status: 'update-available', latestVersion: '2.0.0' }),
      expect.objectContaining({ status: 'update-available', latestVersion: '2.0.0' }),
    ])
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('uses a 10 second timeout for the release request', () => {
    expect(UPDATE_CHECK_TIMEOUT_MS).toBe(10_000)
  })
})
