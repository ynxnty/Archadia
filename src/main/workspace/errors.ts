import type { NotAGitRepositoryReason } from '@shared-contracts/domain'

export class NotAGitRepositoryError extends Error {
  readonly reason: NotAGitRepositoryReason

  constructor(reason: NotAGitRepositoryReason) {
    super('The specified path is not a Git repository')
    this.name = 'NotAGitRepositoryError'
    this.reason = reason
  }
}

export class WorkspaceNotFoundError extends Error {
  readonly workspaceId: string

  constructor(workspaceId: string) {
    super(`Workspace not found: ${workspaceId}`)
    this.name = 'WorkspaceNotFoundError'
    this.workspaceId = workspaceId
  }
}
