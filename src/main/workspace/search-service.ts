import type { SearchQueryResult } from '@shared-contracts/domain'
import type { SearchRepository } from '../db/repositories/search'
import { WorkspaceNotFoundError } from './errors'

export interface SearchService {
  query: (workspaceId: string, query: string, limit?: number) => Promise<SearchQueryResult>
}

export interface SearchServiceDependencies {
  repository: SearchRepository
  findWorkspace: (workspaceId: string) => unknown
}

export function createSearchService(dependencies: SearchServiceDependencies): SearchService {
  return {
    query: async (workspaceId, query, limit) => {
      if (!dependencies.findWorkspace(workspaceId)) {
        throw new WorkspaceNotFoundError(workspaceId)
      }
      const trimmed = query.trim()
      if (trimmed.length === 0) {
        return { workspaceId, query: trimmed, results: [] }
      }
      return {
        workspaceId,
        query: trimmed,
        results: dependencies.repository.search(workspaceId, trimmed, limit),
      }
    },
  }
}
