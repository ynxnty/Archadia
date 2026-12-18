export const NOT_A_GIT_REPOSITORY_REASONS = [
  'path-not-found',
  'not-a-directory',
  'not-a-git-repository',
  'git-unavailable',
] as const

export type NotAGitRepositoryReason = (typeof NOT_A_GIT_REPOSITORY_REASONS)[number]

export interface Workspace {
  id: string
  localPath: string
  name: string
  owner: string | null
  issueIntegrationEnabled: boolean
  createdAt: string
  lastOpenedAt: string
}

export interface RegisterWorkspaceResult {
  workspace: Workspace
  normalized: boolean
  alreadyRegistered: boolean
}

export interface RemoveWorkspaceResult {
  removed: boolean
}

export interface PickFolderResult {
  path: string | null
}
