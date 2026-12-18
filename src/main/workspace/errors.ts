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

export class InvalidAdrDirectoryError extends Error {
  readonly reason = 'outside-workspace' as const

  constructor() {
    super('The ADR directory must be inside the workspace')
    this.name = 'InvalidAdrDirectoryError'
  }
}

export class AdrNotFoundError extends Error {
  readonly workspaceId: string
  readonly adrId: string

  constructor(workspaceId: string, adrId: string) {
    super(`ADR not found: ${adrId}`)
    this.name = 'AdrNotFoundError'
    this.workspaceId = workspaceId
    this.adrId = adrId
  }
}
