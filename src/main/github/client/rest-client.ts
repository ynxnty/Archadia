import { GITHUB_PULL_REQUEST_FILE_LIMIT } from '@shared-contracts/domain'
import { z } from 'zod'

export const GITHUB_API_BASE_URL = 'https://api.github.com'
export const GITHUB_REQUEST_TIMEOUT_MS = 10_000
export const GITHUB_SECONDARY_RATE_LIMIT_RETRY_MS = 60_000

const rawIssueSchema = z.object({
  number: z.number().int(),
  title: z.string(),
  state: z.string(),
  body: z.string().nullable().optional(),
  labels: z
    .array(z.object({ name: z.string() }))
    .optional()
    .default([]),
  user: z.object({ login: z.string() }).nullable().optional(),
  html_url: z.string(),
  closed_at: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
  assignees: z
    .array(z.object({ login: z.string() }))
    .optional()
    .default([]),
  pull_request: z.unknown().optional(),
})

const rawPullRequestSchema = z.object({
  number: z.number().int(),
  title: z.string(),
  state: z.string(),
  body: z.string().nullable().optional(),
  user: z.object({ login: z.string() }).nullable().optional(),
  head: z.object({ ref: z.string() }).optional(),
  base: z.object({ ref: z.string() }).optional(),
  additions: z.number().int().nonnegative().optional().default(0),
  deletions: z.number().int().nonnegative().optional().default(0),
  changed_files: z.number().int().nonnegative().optional().default(0),
  html_url: z.string(),
  closed_at: z.string().nullable().optional(),
  merged_at: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
})

const rawPullFileSchema = z.object({
  filename: z.string(),
  previous_filename: z.string().nullable().optional(),
  status: z.string(),
  additions: z.number().int().nonnegative().optional().default(0),
  deletions: z.number().int().nonnegative().optional().default(0),
  changes: z.number().int().nonnegative().optional().default(0),
})

const rawIssuesSchema = z.array(rawIssueSchema)
const rawPullRequestsSchema = z.array(rawPullRequestSchema)
const rawPullFilesSchema = z.array(rawPullFileSchema)

const rawClosingIssuesResponseSchema = z.object({
  data: z.object({
    repository: z
      .object({
        pullRequest: z
          .object({
            closingIssuesReferences: z.object({
              nodes: z.array(z.object({ number: z.number().int().positive() })),
            }),
          })
          .nullable(),
      })
      .nullable(),
  }),
})

export const CLOSING_ISSUES_REFERENCES_QUERY = `query ClosingIssuesReferences($owner: String!, $repo: String!, $number: Int!) {
  repository(owner: $owner, name: $repo) {
    pullRequest(number: $number) {
      closingIssuesReferences(first: 100) {
        nodes {
          number
        }
      }
    }
  }
}`

export type RawGithubIssue = z.infer<typeof rawIssueSchema>
export type RawGithubPullRequest = z.infer<typeof rawPullRequestSchema>
export type RawGithubPullFile = z.infer<typeof rawPullFileSchema>

export type GithubClientResult<T> =
  | { kind: 'ok'; data: T; etag: string | null }
  | { kind: 'not-modified'; etag: string | null }
  | { kind: 'rate-limited'; retryAt: string }
  | { kind: 'offline' }
  | { kind: 'error'; status: number; message: string }

export interface GithubResourceRequest {
  owner: string
  repo: string
  etag?: string | null
}

export interface GithubIssueDetailRequest {
  owner: string
  repo: string
  issueNumber: number
}

export interface GithubPullRequestFilesRequest {
  owner: string
  repo: string
  pullNumber: number
}

export interface GithubPullRequestFilesData {
  files: RawGithubPullFile[]
  exceedsFileLimit: boolean
}

export interface GithubRestClient {
  fetchIssues: (input: GithubResourceRequest) => Promise<GithubClientResult<RawGithubIssue[]>>
  fetchPullRequests: (
    input: GithubResourceRequest,
  ) => Promise<GithubClientResult<RawGithubPullRequest[]>>
  fetchIssueDetail: (input: GithubIssueDetailRequest) => Promise<GithubClientResult<RawGithubIssue>>
  fetchPullRequestFiles: (
    input: GithubPullRequestFilesRequest,
  ) => Promise<GithubClientResult<GithubPullRequestFilesData>>
  fetchClosingIssuesReferences: (
    input: GithubPullRequestFilesRequest,
  ) => Promise<GithubClientResult<number[]>>
}

export interface GithubRestClientDependencies {
  baseUrl?: string | undefined
  fetch?: typeof fetch | undefined
  getAccessToken?: (() => Promise<string | null>) | undefined
  now?: (() => Date) | undefined
}

function parseHeaderNumber(value: string | null): number | null {
  if (value === null || value.trim() === '') {
    return null
  }
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function parseResetAt(value: string | null): number | null {
  const seconds = parseHeaderNumber(value)
  return seconds === null ? null : seconds * 1000
}

function parseRetryAfter(value: string | null, nowMs: number): number | null {
  if (value === null || value.trim() === '') {
    return null
  }
  const trimmed = value.trim()
  const seconds = Number(trimmed)
  if (Number.isFinite(seconds)) {
    return nowMs + Math.max(0, seconds) * 1000
  }
  const dateMs = Date.parse(trimmed)
  return Number.isNaN(dateMs) ? null : dateMs
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, '')
}

function buildQuery(): string {
  const params = new URLSearchParams({
    state: 'all',
    per_page: '100',
    sort: 'updated',
    direction: 'desc',
  })
  return params.toString()
}

const PULL_FILES_PER_PAGE = 100
const PULL_FILES_MAX_PAGES = GITHUB_PULL_REQUEST_FILE_LIMIT / PULL_FILES_PER_PAGE

function buildPullFilesPath(owner: string, repo: string, pullNumber: number, page: number): string {
  const params = new URLSearchParams({
    per_page: String(PULL_FILES_PER_PAGE),
    page: String(page),
  })
  return `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls/${pullNumber}/files?${params.toString()}`
}

export function createGithubRestClient(
  dependencies: GithubRestClientDependencies = {},
): GithubRestClient {
  const fetchImpl = dependencies.fetch ?? fetch
  const now = dependencies.now ?? (() => new Date())
  const baseUrl = normalizeBaseUrl(dependencies.baseUrl ?? GITHUB_API_BASE_URL)
  let blockedUntilMs: number | null = null

  const request = async <T>(
    path: string,
    schema: z.ZodType<T>,
    etag: string | null | undefined,
  ): Promise<GithubClientResult<T>> => {
    const nowMs = now().getTime()
    if (blockedUntilMs !== null) {
      if (nowMs < blockedUntilMs) {
        return { kind: 'rate-limited', retryAt: new Date(blockedUntilMs).toISOString() }
      }
      blockedUntilMs = null
    }

    let token: string | null = null
    try {
      token = (await dependencies.getAccessToken?.()) ?? null
    } catch {
      token = null
    }

    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Archadia',
      'X-GitHub-Api-Version': '2022-11-28',
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
    if (etag) {
      headers['If-None-Match'] = etag
    }

    let response: Response
    try {
      response = await fetchImpl(`${baseUrl}${path}`, {
        method: 'GET',
        headers,
        signal: AbortSignal.timeout(GITHUB_REQUEST_TIMEOUT_MS),
      })
    } catch {
      return { kind: 'offline' }
    }

    const remaining = parseHeaderNumber(response.headers.get('x-ratelimit-remaining'))
    const resetAtMs = parseResetAt(response.headers.get('x-ratelimit-reset'))
    const retryAfterMs = parseRetryAfter(response.headers.get('retry-after'), nowMs)
    const responseEtag = response.headers.get('etag') ?? etag ?? null

    if (response.status === 304) {
      if (remaining === 0 && resetAtMs !== null && resetAtMs > nowMs) {
        blockedUntilMs = resetAtMs
      }
      return { kind: 'not-modified', etag: responseEtag }
    }

    const bodyText = await response.text().catch(() => '')

    if (response.ok) {
      try {
        const parsed = schema.parse(JSON.parse(bodyText))
        if (remaining === 0 && resetAtMs !== null && resetAtMs > nowMs) {
          blockedUntilMs = resetAtMs
        }
        return { kind: 'ok', data: parsed, etag: responseEtag }
      } catch {
        return {
          kind: 'error',
          status: response.status,
          message: 'GitHub API response was malformed',
        }
      }
    }

    if (response.status === 403 || response.status === 429) {
      const lowered = bodyText.toLowerCase()
      const isRateLimit =
        response.status === 429 ||
        retryAfterMs !== null ||
        remaining === 0 ||
        lowered.includes('rate limit')
      if (isRateLimit) {
        let untilMs = nowMs + GITHUB_SECONDARY_RATE_LIMIT_RETRY_MS
        if (retryAfterMs !== null) {
          untilMs = retryAfterMs
        } else if (remaining === 0 && resetAtMs !== null) {
          untilMs = resetAtMs
        }
        blockedUntilMs = Math.max(untilMs, nowMs + 1)
        return { kind: 'rate-limited', retryAt: new Date(blockedUntilMs).toISOString() }
      }
    }

    return {
      kind: 'error',
      status: response.status,
      message: `GitHub API request failed with ${response.status}`,
    }
  }

  const graphqlRequest = async <T>(
    query: string,
    variables: Record<string, unknown>,
    schema: z.ZodType<T>,
  ): Promise<GithubClientResult<T>> => {
    let token: string | null = null
    try {
      token = (await dependencies.getAccessToken?.()) ?? null
    } catch {
      token = null
    }
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'User-Agent': 'Archadia',
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
    let response: Response
    try {
      response = await fetchImpl(`${baseUrl}/graphql`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ query, variables }),
        signal: AbortSignal.timeout(GITHUB_REQUEST_TIMEOUT_MS),
      })
    } catch {
      return { kind: 'offline' }
    }
    const bodyText = await response.text().catch(() => '')
    if (!response.ok) {
      return {
        kind: 'error',
        status: response.status,
        message: `GitHub GraphQL request failed with ${response.status}`,
      }
    }
    try {
      const parsedJson = JSON.parse(bodyText) as { errors?: unknown }
      if (Array.isArray(parsedJson.errors) && parsedJson.errors.length > 0) {
        return { kind: 'error', status: response.status, message: 'GitHub GraphQL returned errors' }
      }
      return { kind: 'ok', data: schema.parse(parsedJson), etag: null }
    } catch {
      return {
        kind: 'error',
        status: response.status,
        message: 'GitHub GraphQL response was malformed',
      }
    }
  }

  return {
    fetchIssues: ({ owner, repo, etag }) =>
      request(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues?${buildQuery()}`,
        rawIssuesSchema,
        etag,
      ),
    fetchPullRequests: ({ owner, repo, etag }) =>
      request(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls?${buildQuery()}`,
        rawPullRequestsSchema,
        etag,
      ),
    fetchIssueDetail: ({ owner, repo, issueNumber }) =>
      request(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues/${issueNumber}`,
        rawIssueSchema,
        null,
      ),
    fetchPullRequestFiles: async ({ owner, repo, pullNumber }) => {
      const files: RawGithubPullFile[] = []
      for (let page = 1; page <= PULL_FILES_MAX_PAGES; page += 1) {
        const result = await request(
          buildPullFilesPath(owner, repo, pullNumber, page),
          rawPullFilesSchema,
          null,
        )
        if (result.kind !== 'ok') {
          return result
        }
        files.push(...result.data.slice(0, GITHUB_PULL_REQUEST_FILE_LIMIT - files.length))
        if (result.data.length < PULL_FILES_PER_PAGE) {
          return { kind: 'ok', data: { files, exceedsFileLimit: false }, etag: null }
        }
      }

      const probe = await request(
        buildPullFilesPath(owner, repo, pullNumber, PULL_FILES_MAX_PAGES + 1),
        rawPullFilesSchema,
        null,
      )
      if (probe.kind === 'ok') {
        return {
          kind: 'ok',
          data: {
            files: files.slice(0, GITHUB_PULL_REQUEST_FILE_LIMIT),
            exceedsFileLimit: probe.data.length > 0,
          },
          etag: null,
        }
      }
      if (probe.kind === 'error' && probe.status === 422) {
        return {
          kind: 'ok',
          data: {
            files: files.slice(0, GITHUB_PULL_REQUEST_FILE_LIMIT),
            exceedsFileLimit: false,
          },
          etag: null,
        }
      }
      return probe
    },
    fetchClosingIssuesReferences: async ({ owner, repo, pullNumber }) => {
      const result = await graphqlRequest(
        CLOSING_ISSUES_REFERENCES_QUERY,
        { owner, repo, number: pullNumber },
        rawClosingIssuesResponseSchema,
      )
      if (result.kind !== 'ok') {
        return result
      }
      const nodes = result.data.data.repository?.pullRequest?.closingIssuesReferences.nodes ?? []
      return {
        kind: 'ok',
        data: [...new Set(nodes.map((node) => node.number))].sort((left, right) => left - right),
        etag: null,
      }
    },
  }
}
