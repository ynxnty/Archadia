import type {
  AdrLinkRoute,
  AdrPullRequestLinks,
  AdrSummary,
  GithubWorkspaceItems,
  IssueLinks,
  LinkedAdr,
  PullRequestImpactResult,
  PullRequestLinks,
  Workspace,
  WorkspaceLinksResult,
} from '@shared-contracts/domain'
import { WorkspaceNotFoundError } from './errors'
import { extractAdrBodyReferences } from './link-rules'

export interface LinkService {
  resolve: (workspaceId: string) => Promise<WorkspaceLinksResult>
}

export interface LinkServiceDependencies {
  findWorkspace: (workspaceId: string) => Workspace | undefined
  listGithubItems: (workspaceId: string) => GithubWorkspaceItems
  getClosingIssues: (workspaceId: string, pullNumber: number) => Promise<number[]>
  evaluateImpact: (workspaceId: string, pullNumber: number) => Promise<PullRequestImpactResult>
  listAdrs: (workspaceId: string) => Promise<{ readonly adrs: readonly AdrSummary[] }>
}

function emptyAdrRoute(via: AdrLinkRoute['via']): AdrLinkRoute {
  return { via, components: [], references: [], pullRequestNumbers: [] }
}

function addAdrRoute(
  links: Map<string, LinkedAdr>,
  adr: Pick<AdrSummary, 'id' | 'title'>,
  route: AdrLinkRoute,
): void {
  const existing = links.get(adr.id)
  if (existing) {
    existing.routes.push(route)
    return
  }
  links.set(adr.id, { adrId: adr.id, title: adr.title, routes: [route] })
}

function sortLinkedAdrs(links: ReadonlyMap<string, LinkedAdr>): LinkedAdr[] {
  return [...links.values()].sort((left, right) => left.adrId.localeCompare(right.adrId))
}

interface PullRequestLinkData {
  readonly number: number
  readonly title: string
  readonly impactedComponentIds: string[]
  readonly closingIssueNumbers: number[]
  readonly adrs: Map<string, LinkedAdr>
}

export function createLinkService(dependencies: LinkServiceDependencies): LinkService {
  return {
    resolve: async (workspaceId) => {
      if (!dependencies.findWorkspace(workspaceId)) {
        throw new WorkspaceNotFoundError(workspaceId)
      }
      const [githubItems, adrList] = await Promise.all([
        Promise.resolve(dependencies.listGithubItems(workspaceId)),
        dependencies.listAdrs(workspaceId),
      ])
      const adrSummaries = [...adrList.adrs].sort((left, right) => left.id.localeCompare(right.id))
      const adrById = new Map(adrSummaries.map((adr) => [adr.id, adr]))
      const pullRequests = [...githubItems.pullRequests].sort(
        (left, right) => left.number - right.number,
      )
      const issues = [...githubItems.issues].sort((left, right) => left.number - right.number)

      const pullRequestData: PullRequestLinkData[] = []
      for (const pullRequest of pullRequests) {
        const [impact, closingIssues] = await Promise.all([
          dependencies.evaluateImpact(workspaceId, pullRequest.number),
          dependencies.getClosingIssues(workspaceId, pullRequest.number),
        ])
        const impactedComponentIds = [
          ...new Set(impact.impactedComponents.map((component) => component.componentId)),
        ].sort((left, right) => left.localeCompare(right))
        const impactedSet = new Set(impactedComponentIds)
        const adrLinks = new Map<string, LinkedAdr>()

        for (const adr of adrSummaries) {
          const components = [...new Set(adr.components.filter((id) => impactedSet.has(id)))].sort(
            (left, right) => left.localeCompare(right),
          )
          if (components.length > 0) {
            addAdrRoute(adrLinks, adr, {
              ...emptyAdrRoute('component'),
              components,
            })
          }
        }

        for (const [adrId, references] of extractAdrBodyReferences(
          pullRequest.body,
          adrSummaries,
        )) {
          const adr = adrById.get(adrId)
          if (adr) {
            addAdrRoute(adrLinks, adr, {
              ...emptyAdrRoute('body'),
              references,
            })
          }
        }

        pullRequestData.push({
          number: pullRequest.number,
          title: pullRequest.title,
          impactedComponentIds,
          closingIssueNumbers: [...new Set(closingIssues)].sort((left, right) => left - right),
          adrs: adrLinks,
        })
      }

      const issueLinks: IssueLinks[] = issues.map((issue) => {
        const linkedPullRequests = pullRequestData.filter((pullRequest) =>
          pullRequest.closingIssueNumbers.includes(issue.number),
        )
        const impactedComponentIds = [
          ...new Set(linkedPullRequests.flatMap((pullRequest) => pullRequest.impactedComponentIds)),
        ].sort((left, right) => left.localeCompare(right))
        const adrLinks = new Map<string, LinkedAdr>()

        for (const [adrId, references] of extractAdrBodyReferences(issue.body, adrSummaries)) {
          const adr = adrById.get(adrId)
          if (adr) {
            addAdrRoute(adrLinks, adr, {
              ...emptyAdrRoute('body'),
              references,
            })
          }
        }

        for (const pullRequest of linkedPullRequests) {
          for (const linkedAdr of pullRequest.adrs.values()) {
            const existing = adrLinks.get(linkedAdr.adrId)
            if (existing) {
              const route = existing.routes.find((candidate) => candidate.via === 'pull-request')
              if (route) {
                route.pullRequestNumbers = [
                  ...new Set([...route.pullRequestNumbers, pullRequest.number]),
                ].sort((left, right) => left - right)
              } else {
                existing.routes.push({
                  ...emptyAdrRoute('pull-request'),
                  pullRequestNumbers: [pullRequest.number],
                })
              }
            } else {
              const adr = adrById.get(linkedAdr.adrId)
              if (adr) {
                addAdrRoute(adrLinks, adr, {
                  ...emptyAdrRoute('pull-request'),
                  pullRequestNumbers: [pullRequest.number],
                })
              }
            }
          }
        }

        return {
          number: issue.number,
          title: issue.title,
          closingPullRequestNumbers: linkedPullRequests.map((pullRequest) => pullRequest.number),
          impactedComponentIds,
          adrs: sortLinkedAdrs(adrLinks),
        }
      })

      const adrPullRequestLinks: AdrPullRequestLinks[] = adrSummaries.map((adr) => ({
        adrId: adr.id,
        title: adr.title,
        pullRequestNumbers: pullRequestData
          .filter((pullRequest) => pullRequest.adrs.has(adr.id))
          .map((pullRequest) => pullRequest.number)
          .sort((left, right) => left - right),
      }))

      const pullRequestLinks: PullRequestLinks[] = pullRequestData.map((pullRequest) => ({
        number: pullRequest.number,
        title: pullRequest.title,
        impactedComponentIds: pullRequest.impactedComponentIds,
        closingIssueNumbers: pullRequest.closingIssueNumbers,
        adrs: sortLinkedAdrs(pullRequest.adrs),
      }))

      return {
        workspaceId,
        pullRequests: pullRequestLinks,
        issues: issueLinks,
        adrs: adrPullRequestLinks,
      }
    },
  }
}
