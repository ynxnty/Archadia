import type {
  GithubIssue,
  GithubPullRequest,
  SearchResult,
  SearchResultKind,
} from '@shared-contracts/domain'
import { sql } from 'drizzle-orm'
import type { ArchadiaDatabase } from '../database'

export type SearchIndexKind = 'adr' | 'pull_request' | 'issue'

export interface SearchIndexEntry {
  id: string
  title: string
  subtitle: string | null
  body: string
}

export interface AdrSearchEntry {
  id: string
  title: string
  subtitle: string | null
  body: string
}

export interface SearchRepository {
  replaceEntries: (
    workspaceId: string,
    kind: SearchIndexKind,
    entries: readonly SearchIndexEntry[],
  ) => void
  indexAdrs: (workspaceId: string, adrs: readonly AdrSearchEntry[]) => void
  indexIssues: (workspaceId: string, issues: readonly GithubIssue[]) => void
  indexPullRequests: (workspaceId: string, pullRequests: readonly GithubPullRequest[]) => void
  search: (workspaceId: string, query: string, limit?: number) => SearchResult[]
}

interface SearchRow {
  kind: string
  entity_id: string
  title: string
  subtitle: string | null
}

interface ComponentRow {
  id: string
  title: string
  statement: string
}

const KIND_ORDER: Record<SearchResultKind, number> = {
  component: 0,
  pull_request: 1,
  issue: 2,
  adr: 3,
}

function tokenizeQuery(query: string): string[] {
  return query.match(/[\p{L}\p{N}_]+/gu) ?? []
}

function buildFtsQuery(query: string): string | null {
  const tokens = tokenizeQuery(query)
  if (tokens.length === 0) {
    return null
  }
  return tokens.map((token) => `"${token.replaceAll('"', '""')}"*`).join(' ')
}

function escapeLikeToken(token: string): string {
  return token.toLowerCase().replaceAll('!', '!!').replaceAll('%', '!%').replaceAll('_', '!_')
}

function parseResultKind(value: string): SearchResultKind | null {
  switch (value) {
    case 'adr':
    case 'pull_request':
    case 'issue':
      return value
    default:
      return null
  }
}

function parseNumber(kind: SearchResultKind, id: string): number | null {
  if (kind !== 'pull_request' && kind !== 'issue') {
    return null
  }
  const parsed = Number(id)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

export function createSearchRepository(db: ArchadiaDatabase): SearchRepository {
  const replaceEntries = (
    workspaceId: string,
    kind: SearchIndexKind,
    entries: readonly SearchIndexEntry[],
  ) => {
    db.transaction((tx) => {
      tx.run(sql`DELETE FROM search_fts WHERE workspace_id = ${workspaceId} AND kind = ${kind}`)
      for (const entry of entries) {
        tx.run(
          sql`INSERT INTO search_fts (workspace_id, kind, entity_id, title, body, subtitle)
              VALUES (${workspaceId}, ${kind}, ${entry.id}, ${entry.title}, ${entry.body}, ${entry.subtitle})`,
        )
      }
    })
  }

  return {
    replaceEntries,
    indexAdrs: (workspaceId, adrs) => {
      replaceEntries(
        workspaceId,
        'adr',
        adrs.map((adr) => ({
          id: adr.id,
          title: adr.title,
          subtitle: adr.subtitle,
          body: adr.body,
        })),
      )
    },
    indexIssues: (workspaceId, issues) => {
      replaceEntries(
        workspaceId,
        'issue',
        issues.map((issue) => ({
          id: String(issue.number),
          title: issue.title,
          subtitle: `Issue #${issue.number} · @${issue.authorLogin}`,
          body: issue.body,
        })),
      )
    },
    indexPullRequests: (workspaceId, pullRequests) => {
      replaceEntries(
        workspaceId,
        'pull_request',
        pullRequests.map((pullRequest) => ({
          id: String(pullRequest.number),
          title: pullRequest.title,
          subtitle: `PR #${pullRequest.number} · @${pullRequest.authorLogin}`,
          body: pullRequest.body,
        })),
      )
    },
    search: (workspaceId, query, limit = 50) => {
      const results: SearchResult[] = []
      const tokens = tokenizeQuery(query)

      if (tokens.length > 0) {
        const likeConditions = tokens.map((token) => {
          const like = `%${escapeLikeToken(token)}%`
          return sql`(lower(id) LIKE ${like} ESCAPE '!' OR lower(title) LIKE ${like} ESCAPE '!' OR lower(statement) LIKE ${like} ESCAPE '!' OR lower(COALESCE(description, '')) LIKE ${like} ESCAPE '!')`
        })
        const componentRows = db.all<ComponentRow>(
          sql`SELECT id, title, statement
              FROM ael_spec_components
              WHERE workspace_id = ${workspaceId}
                AND ${sql.join(likeConditions, sql` AND `)}
              ORDER BY id
              LIMIT ${limit}`,
        )
        for (const row of componentRows) {
          results.push({
            kind: 'component',
            id: row.id,
            title: row.title || row.id,
            subtitle: row.statement || null,
            number: null,
          })
        }
      }

      const ftsQuery = buildFtsQuery(query)
      if (ftsQuery) {
        const rows = db.all<SearchRow>(
          sql`SELECT kind, entity_id, title, subtitle
              FROM search_fts
              WHERE search_fts MATCH ${ftsQuery}
                AND workspace_id = ${workspaceId}
              ORDER BY bm25(search_fts)
              LIMIT ${limit * 3}`,
        )
        for (const row of rows) {
          const kind = parseResultKind(row.kind)
          if (!kind) {
            continue
          }
          results.push({
            kind,
            id: row.entity_id,
            title: row.title,
            subtitle: row.subtitle,
            number: parseNumber(kind, row.entity_id),
          })
        }
      }

      return results
        .sort((left, right) => {
          const kind = KIND_ORDER[left.kind] - KIND_ORDER[right.kind]
          if (kind !== 0) {
            return kind
          }
          const title = left.title.localeCompare(right.title)
          return title !== 0 ? title : left.id.localeCompare(right.id)
        })
        .slice(0, limit)
    },
  }
}
