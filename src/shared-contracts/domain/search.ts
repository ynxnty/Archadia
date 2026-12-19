export const SEARCH_RESULT_KINDS = ['component', 'pull_request', 'issue', 'adr'] as const

export type SearchResultKind = (typeof SEARCH_RESULT_KINDS)[number]

export interface SearchResult {
  kind: SearchResultKind
  id: string
  title: string
  subtitle: string | null
  number: number | null
}

export interface SearchQueryResult {
  workspaceId: string
  query: string
  results: SearchResult[]
}
