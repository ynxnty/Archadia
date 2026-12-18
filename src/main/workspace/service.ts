import { randomUUID } from 'node:crypto'
import { basename } from 'node:path'
import type { RegisterWorkspaceResult, Workspace } from '@shared-contracts/domain'
import type { WorkspaceRepository } from '../db/repositories/workspaces'
import { type ResolvedRepositoryRoot, readOriginUrl, resolveRepositoryRoot } from './git'
import { parseGitHubOrigin } from './origin'

export interface WorkspaceService {
  register: (path: string) => Promise<RegisterWorkspaceResult>
  list: () => Workspace[]
  remove: (id: string) => boolean
}

export interface WorkspaceServiceDependencies {
  repository: WorkspaceRepository
  resolveRepositoryRoot?: (path: string) => Promise<ResolvedRepositoryRoot>
  readOriginUrl?: (root: string) => Promise<string | null>
  now?: () => Date
  generateId?: () => string
}

export function createWorkspaceService(
  dependencies: WorkspaceServiceDependencies,
): WorkspaceService {
  const resolveRoot = dependencies.resolveRepositoryRoot ?? resolveRepositoryRoot
  const readOrigin = dependencies.readOriginUrl ?? readOriginUrl
  const now = dependencies.now ?? (() => new Date())
  const generateId = dependencies.generateId ?? randomUUID

  return {
    register: async (inputPath) => {
      const { root, normalized } = await resolveRoot(inputPath)
      const timestamp = now().toISOString()

      const existing = dependencies.repository.findByLocalPath(root)
      if (existing) {
        const workspace =
          dependencies.repository.updateLastOpenedAt(existing.id, timestamp) ?? existing
        return { workspace, normalized, alreadyRegistered: true }
      }

      const originUrl = await readOrigin(root)
      const github = parseGitHubOrigin(originUrl)
      const workspace: Workspace = {
        id: generateId(),
        localPath: root,
        name: github?.name ?? (basename(root) || root),
        owner: github?.owner ?? null,
        issueIntegrationEnabled: github !== null,
        createdAt: timestamp,
        lastOpenedAt: timestamp,
      }

      try {
        const created = dependencies.repository.create(workspace)
        return { workspace: created, normalized, alreadyRegistered: false }
      } catch (error) {
        const raced = dependencies.repository.findByLocalPath(root)
        if (raced) {
          return { workspace: raced, normalized, alreadyRegistered: true }
        }
        throw error
      }
    },
    list: () => dependencies.repository.list(),
    remove: (id) => dependencies.repository.remove(id),
  }
}
