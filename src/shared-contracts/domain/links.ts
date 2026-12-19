export const ADR_LINK_ROUTE_KINDS = ['component', 'body', 'pull-request'] as const

export type AdrLinkRouteKind = (typeof ADR_LINK_ROUTE_KINDS)[number]

export interface AdrLinkRoute {
  via: AdrLinkRouteKind
  components: string[]
  references: string[]
  pullRequestNumbers: number[]
}

export interface LinkedAdr {
  adrId: string
  title: string
  routes: AdrLinkRoute[]
}

export interface PullRequestLinks {
  number: number
  title: string
  impactedComponentIds: string[]
  closingIssueNumbers: number[]
  adrs: LinkedAdr[]
}

export interface IssueLinks {
  number: number
  title: string
  closingPullRequestNumbers: number[]
  impactedComponentIds: string[]
  adrs: LinkedAdr[]
}

export interface AdrPullRequestLinks {
  adrId: string
  title: string
  pullRequestNumbers: number[]
}

export interface WorkspaceLinksResult {
  workspaceId: string
  pullRequests: PullRequestLinks[]
  issues: IssueLinks[]
  adrs: AdrPullRequestLinks[]
}
