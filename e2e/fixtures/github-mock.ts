import { createHash } from 'node:crypto'
import { createServer, type IncomingHttpHeaders } from 'node:http'
import type { AddressInfo } from 'node:net'

export const GITHUB_API_URL_ENV = 'ARCHADIA_GITHUB_API_URL'

export interface MockGitHubRequest {
  readonly method: string
  readonly path: string
  readonly query: URLSearchParams
  readonly headers: IncomingHttpHeaders
  readonly body: string
}

export interface MockGitHubResponse {
  readonly status?: number
  readonly headers?: Record<string, string>
  readonly body?: unknown
}

export type MockGitHubRoute = (request: MockGitHubRequest) => MockGitHubResponse | undefined

export interface GitHubMockLabel {
  readonly name: string
  readonly color?: string
}

export interface GitHubMockUser {
  readonly login: string
}

export interface GitHubMockIssue {
  readonly number: number
  readonly title: string
  readonly state: 'open' | 'closed'
  readonly body: string
  readonly labels: readonly GitHubMockLabel[]
  readonly user: GitHubMockUser
  readonly html_url: string
  readonly assignees?: readonly GitHubMockUser[]
  readonly pull_request?: {
    readonly merged_at: string | null
  }
}

export interface GitHubMockPullRequest {
  readonly number: number
  readonly title: string
  readonly state: 'open' | 'closed'
  readonly body: string
  readonly user: GitHubMockUser
  readonly head: {
    readonly ref: string
    readonly sha: string
  }
  readonly base: {
    readonly ref: string
  }
  readonly additions: number
  readonly deletions: number
  readonly changed_files: number
  readonly html_url: string
}

export interface GitHubMockPullFile {
  readonly filename: string
  readonly status: 'added' | 'modified' | 'removed' | 'renamed'
  readonly previous_filename?: string
  readonly additions: number
  readonly deletions: number
  readonly changes: number
}

export interface GitHubMockFixture {
  readonly issues: readonly GitHubMockIssue[]
  readonly pulls: readonly GitHubMockPullRequest[]
  readonly pullFiles: Readonly<Record<number, readonly GitHubMockPullFile[]>>
  readonly closingIssuesReferences: Readonly<Record<number, readonly number[]>>
}

export const defaultGitHubFixture: GitHubMockFixture = {
  issues: [
    {
      number: 1,
      title: 'Show architecture canvas',
      state: 'open',
      body: 'Display components from the AEL Spec on the architecture canvas.',
      labels: [{ name: 'type:feat', color: '1D76DB' }],
      user: { login: 'archadia-e2e' },
      html_url: 'https://github.com/archadia-fixture/archadia-fixture/issues/1',
    },
  ],
  pulls: [
    {
      number: 2,
      title: 'Render architecture nodes',
      state: 'open',
      body: 'Closes #1',
      user: { login: 'archadia-e2e' },
      head: { ref: 'feature/architecture-canvas', sha: 'fixture-head-sha' },
      base: { ref: 'main' },
      additions: 15,
      deletions: 3,
      changed_files: 1,
      html_url: 'https://github.com/archadia-fixture/archadia-fixture/pull/2',
    },
  ],
  pullFiles: {
    2: [
      {
        filename: 'src/renderer/app/index.tsx',
        status: 'modified',
        additions: 15,
        deletions: 3,
        changes: 18,
      },
    ],
  },
  closingIssuesReferences: {
    2: [1],
  },
}

export interface StartGitHubMockOptions {
  fixture?: Partial<GitHubMockFixture>
  routes?: MockGitHubRoute[]
}

export interface GitHubMock {
  readonly url: string
  readonly requests: MockGitHubRequest[]
  setRoutes: (routes: MockGitHubRoute[]) => void
  addRoute: (route: MockGitHubRoute) => void
  reset: () => void
  env: () => Record<string, string>
  close: () => Promise<void>
}

function mergeFixture(fixture: Partial<GitHubMockFixture> | undefined): GitHubMockFixture {
  return {
    issues: fixture?.issues ?? defaultGitHubFixture.issues,
    pulls: fixture?.pulls ?? defaultGitHubFixture.pulls,
    pullFiles: fixture?.pullFiles ?? defaultGitHubFixture.pullFiles,
    closingIssuesReferences:
      fixture?.closingIssuesReferences ?? defaultGitHubFixture.closingIssuesReferences,
  }
}

function createDefaultRoutes(fixture: GitHubMockFixture): MockGitHubRoute[] {
  return [
    (request) => {
      const match = /^\/repos\/([^/]+)\/([^/]+)$/.exec(request.path)
      if (request.method !== 'GET' || !match) {
        return undefined
      }
      const [, owner, repo] = match
      return {
        body: {
          id: 1,
          name: repo,
          full_name: `${owner}/${repo}`,
          private: false,
          default_branch: 'main',
        },
      }
    },
    (request) => {
      if (request.method !== 'GET' || !/^\/repos\/[^/]+\/[^/]+\/issues$/.test(request.path)) {
        return undefined
      }
      return { body: fixture.issues }
    },
    (request) => {
      const match = /^\/repos\/[^/]+\/[^/]+\/issues\/(\d+)$/.exec(request.path)
      if (request.method !== 'GET' || !match) {
        return undefined
      }
      const issueNumber = Number(match[1])
      const issue = fixture.issues.find((candidate) => candidate.number === issueNumber)
      if (!issue) {
        return { status: 404, body: { message: 'Not Found' } }
      }
      return { body: { ...issue, assignees: issue.assignees ?? [] } }
    },
    (request) => {
      if (request.method !== 'GET' || !/^\/repos\/[^/]+\/[^/]+\/pulls$/.test(request.path)) {
        return undefined
      }
      return { body: fixture.pulls }
    },
    (request) => {
      const match = /^\/repos\/[^/]+\/[^/]+\/pulls\/(\d+)\/files$/.exec(request.path)
      if (request.method !== 'GET' || !match) {
        return undefined
      }
      const pullNumber = Number(match[1])
      return { body: fixture.pullFiles[pullNumber] ?? [] }
    },
    (request) => {
      if (request.method !== 'POST' || request.path !== '/graphql') {
        return undefined
      }
      let variables: { number?: unknown } | undefined
      try {
        const parsed = JSON.parse(request.body || '{}') as {
          variables?: { number?: unknown }
        }
        variables = parsed.variables
      } catch {
        return { status: 400, body: { message: 'Invalid GraphQL request body' } }
      }
      const pullNumber = typeof variables?.number === 'number' ? variables.number : undefined
      const references =
        pullNumber === undefined ? [] : (fixture.closingIssuesReferences[pullNumber] ?? [])
      return {
        body: {
          data: {
            repository: {
              pullRequest: {
                closingIssuesReferences: {
                  nodes: references.map((number) => ({ number })),
                },
              },
            },
          },
        },
      }
    },
    (request) => {
      if (request.method !== 'GET' || request.path !== '/user') {
        return undefined
      }
      return { body: { login: 'archadia-e2e', id: 1 } }
    },
  ]
}

function writeMockResponse(
  response: MockGitHubResponse,
  request: MockGitHubRequest,
  writeHead: (status: number, headers: Record<string, string>) => void,
  end: (body?: string) => void,
): void {
  const status = response.status ?? 200
  const headers: Record<string, string> = { ...(response.headers ?? {}) }
  let payload: string | undefined

  if (response.body !== undefined) {
    payload = typeof response.body === 'string' ? response.body : JSON.stringify(response.body)
    const hasContentType = Object.keys(headers).some((key) => key.toLowerCase() === 'content-type')
    if (!hasContentType) {
      headers['content-type'] =
        typeof response.body === 'string'
          ? 'text/plain; charset=utf-8'
          : 'application/json; charset=utf-8'
    }
  }

  const etag =
    headers.etag ??
    (payload !== undefined && status === 200
      ? `"${createHash('sha1').update(payload).digest('hex')}"`
      : undefined)
  if (etag) {
    headers.etag = etag
  }

  if (status === 200 && etag && request.headers['if-none-match'] === etag) {
    writeHead(304, headers)
    end()
    return
  }

  if (payload !== undefined) {
    headers['content-length'] = String(Buffer.byteLength(payload))
  }

  writeHead(status, headers)
  end(status === 204 || status === 304 ? undefined : payload)
}

export async function startGitHubMock(options: StartGitHubMockOptions = {}): Promise<GitHubMock> {
  const fixture = mergeFixture(options.fixture)
  const defaultRoutes = createDefaultRoutes(fixture)
  const initialRoutes = [...(options.routes ?? [])]
  let customRoutes = [...initialRoutes]
  const requests: MockGitHubRequest[] = []

  const server = createServer((incoming, outgoing) => {
    const chunks: Buffer[] = []
    incoming.on('data', (chunk: Buffer | string) => {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
    })
    incoming.on('end', () => {
      const url = new URL(incoming.url ?? '/', 'http://127.0.0.1')
      const request: MockGitHubRequest = {
        method: incoming.method ?? 'GET',
        path: url.pathname,
        query: url.searchParams,
        headers: incoming.headers,
        body: Buffer.concat(chunks).toString('utf8'),
      }
      requests.push(request)

      try {
        let matched: MockGitHubResponse | undefined
        for (const route of [...customRoutes, ...defaultRoutes]) {
          matched = route(request)
          if (matched) {
            break
          }
        }
        const response = matched ?? {
          status: 404,
          body: { message: `No mock route for ${request.method} ${request.path}` },
        }
        writeMockResponse(
          response,
          request,
          (status, headers) => outgoing.writeHead(status, headers),
          (body) => outgoing.end(body),
        )
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown mock server error'
        outgoing.writeHead(500, { 'content-type': 'application/json; charset=utf-8' })
        outgoing.end(JSON.stringify({ message }))
      }
    })
  })

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => resolve())
  })

  const address = server.address() as AddressInfo
  const url = `http://127.0.0.1:${address.port}`
  let closed = false

  return {
    url,
    requests,
    setRoutes: (routes) => {
      customRoutes = [...routes]
    },
    addRoute: (route) => {
      customRoutes.push(route)
    },
    reset: () => {
      requests.length = 0
      customRoutes = [...initialRoutes]
    },
    env: () => ({ [GITHUB_API_URL_ENV]: url }),
    close: async () => {
      if (closed) {
        return
      }
      closed = true
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error)
            return
          }
          resolve()
        })
        server.closeAllConnections()
      })
    },
  }
}
