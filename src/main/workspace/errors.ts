import type { NotAGitRepositoryReason } from '@shared-contracts/domain'

export class NotAGitRepositoryError extends Error {
  readonly reason: NotAGitRepositoryReason

  constructor(reason: NotAGitRepositoryReason) {
    super('The specified path is not a Git repository')
    this.name = 'NotAGitRepositoryError'
    this.reason = reason
  }
}
