export type GithubRequestFailureKind = 'rate-limited' | 'offline' | 'error' | 'unavailable'

export class GithubRequestError extends Error {
  readonly kind: GithubRequestFailureKind
  readonly status: number | null
  readonly retryAt: string | null

  constructor(
    kind: GithubRequestFailureKind,
    message: string,
    options: { status?: number | null; retryAt?: string | null } = {},
  ) {
    super(message)
    this.name = 'GithubRequestError'
    this.kind = kind
    this.status = options.status ?? null
    this.retryAt = options.retryAt ?? null
  }
}

export class GithubWorkspaceNotFoundError extends Error {
  readonly workspaceId: string

  constructor(workspaceId: string) {
    super(`Workspace not found: ${workspaceId}`)
    this.name = 'GithubWorkspaceNotFoundError'
    this.workspaceId = workspaceId
  }
}
