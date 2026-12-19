import type {
  AdrSummary,
  GithubIssue,
  GithubPullRequest,
  PullRequestImpactResult,
  Workspace,
} from '@shared-contracts/domain'
import { describe, expect, it } from 'vitest'
import { WorkspaceNotFoundError } from './errors'
import { createLinkService } from './link-service'

const workspace: Workspace = {
  id: 'workspace-1',
  localPath: '/tmp/archadia-links',
  name: 'archadia',
  owner: 'acme',
  issueIntegrationEnabled: true,
  createdAt: '2026-12-18T00:00:00.000Z',
  lastOpenedAt: '2026-12-18T00:00:00.000Z',
}

function pullRequest(number: number, title: string, body: string): GithubPullRequest {
  return {
    number,
    title,
    state: 'open',
    body,
    authorLogin: 'alice',
    headRef: `feature/${number}`,
    baseRef: 'main',
    additions: 1,
    deletions: 1,
    changedFiles: 1,
    htmlUrl: `https://github.com/acme/archadia/pull/${number}`,
    closedAt: null,
    mergedAt: null,
    updatedAt: null,
  }
}

function issue(number: number, title: string, body: string): GithubIssue {
  return {
    number,
    title,
    state: 'open',
    body,
    labels: [],
    authorLogin: 'alice',
    htmlUrl: `https://github.com/acme/archadia/issues/${number}`,
    closedAt: null,
    updatedAt: null,
  }
}

function adr(
  id: string,
  title: string,
  components: string[],
  fileName = `${String(Number(id.replace('ADR-', ''))).padStart(4, '0')}-${id.toLowerCase()}.md`,
): AdrSummary {
  const number = Number(id.replace('ADR-', ''))
  return {
    id,
    number,
    fileName,
    filePath: `docs/adr/${fileName}`,
    title,
    status: 'accepted',
    date: null,
    format: 'nygard',
    parsed: true,
    components,
    componentWarnings: [],
  }
}

function impact(componentIds: string[]): PullRequestImpactResult {
  return {
    workspaceId: 'workspace-1',
    pullNumber: 10,
    exceedsFileLimit: false,
    impactedComponents: componentIds.map((componentId) => ({
      componentId,
      fileCount: 1,
      additions: 1,
      deletions: 1,
      files: [],
    })),
    unmappedFiles: [],
  }
}

describe('deterministic link resolution', () => {
  it('derives PR, Issue, and ADR links with route information', async () => {
    const adrSummaries = [
      adr('ADR-0001', 'Renderer ADR', ['renderer_fsd'], '0001-renderer.md'),
      adr('ADR-0002', 'Bridge ADR', ['orpc_bridge'], '0002-bridge.md'),
      adr('ADR-0003', 'Unrelated ADR', ['unrelated'], '0003-unrelated.md'),
      adr('ADR-0012', 'Referenced ADR', ['unrelated'], '0012-referenced.md'),
    ]
    const pullRequests = [
      pullRequest(10, 'Feature PR', 'Implements ADR-12 and docs/adr/0002-bridge.md. Closes #1.'),
      pullRequest(11, 'No links PR', 'Mentions #2 only.'),
    ]
    const issues = [
      issue(1, 'Linked issue', 'Follows adr-2 and docs/adr/0001-renderer.md.'),
      issue(2, 'Unlinked issue', 'Nothing links here.'),
    ]
    const impacts = new Map([
      [10, impact(['renderer_fsd'])],
      [11, impact(['orpc_bridge'])],
    ])
    const closingIssues = new Map([
      [10, [1]],
      [11, []],
    ])

    const service = createLinkService({
      findWorkspace: (id) => (id === workspace.id ? workspace : undefined),
      listGithubItems: () => ({
        workspaceId: workspace.id,
        issues,
        pullRequests,
        lastSyncedAt: null,
        lastSyncStatus: null,
        offline: false,
        rateLimited: false,
      }),
      getClosingIssues: async (_workspaceId, pullNumber) => closingIssues.get(pullNumber) ?? [],
      evaluateImpact: async (_workspaceId, pullNumber) => {
        const result = impacts.get(pullNumber) ?? impact([])
        return { ...result, pullNumber }
      },
      listAdrs: async () => ({ adrs: adrSummaries }),
    })

    const result = await service.resolve('workspace-1')
    expect(result.workspaceId).toBe('workspace-1')

    const pr10 = result.pullRequests.find((pr) => pr.number === 10)
    expect(pr10).toEqual({
      number: 10,
      title: 'Feature PR',
      impactedComponentIds: ['renderer_fsd'],
      closingIssueNumbers: [1],
      adrs: [
        {
          adrId: 'ADR-0001',
          title: 'Renderer ADR',
          routes: [
            {
              via: 'component',
              components: ['renderer_fsd'],
              references: [],
              pullRequestNumbers: [],
            },
          ],
        },
        {
          adrId: 'ADR-0002',
          title: 'Bridge ADR',
          routes: [
            {
              via: 'body',
              components: [],
              references: ['docs/adr/0002-bridge.md'],
              pullRequestNumbers: [],
            },
          ],
        },
        {
          adrId: 'ADR-0012',
          title: 'Referenced ADR',
          routes: [
            {
              via: 'body',
              components: [],
              references: ['ADR-12'],
              pullRequestNumbers: [],
            },
          ],
        },
      ],
    })

    const issue1 = result.issues.find((entry) => entry.number === 1)
    expect(issue1).toMatchObject({
      number: 1,
      closingPullRequestNumbers: [10],
      impactedComponentIds: ['renderer_fsd'],
    })
    expect(issue1?.adrs.map((entry) => entry.adrId)).toEqual(['ADR-0001', 'ADR-0002', 'ADR-0012'])
    expect(issue1?.adrs.find((entry) => entry.adrId === 'ADR-0001')?.routes).toEqual([
      {
        via: 'body',
        components: [],
        references: ['docs/adr/0001-renderer.md'],
        pullRequestNumbers: [],
      },
      {
        via: 'pull-request',
        components: [],
        references: [],
        pullRequestNumbers: [10],
      },
    ])
    expect(issue1?.adrs.find((entry) => entry.adrId === 'ADR-0012')?.routes).toEqual([
      {
        via: 'pull-request',
        components: [],
        references: [],
        pullRequestNumbers: [10],
      },
    ])

    expect(result.issues.find((entry) => entry.number === 2)).toEqual({
      number: 2,
      title: 'Unlinked issue',
      closingPullRequestNumbers: [],
      impactedComponentIds: [],
      adrs: [],
    })

    expect(result.adrs).toEqual([
      { adrId: 'ADR-0001', title: 'Renderer ADR', pullRequestNumbers: [10] },
      { adrId: 'ADR-0002', title: 'Bridge ADR', pullRequestNumbers: [10, 11] },
      { adrId: 'ADR-0003', title: 'Unrelated ADR', pullRequestNumbers: [] },
      { adrId: 'ADR-0012', title: 'Referenced ADR', pullRequestNumbers: [10] },
    ])
  })

  it('accepts lowercase adr references in issue bodies and unions closing PR impacts', async () => {
    const closing = new Map([
      [5, [3, 1]],
      [6, [1]],
    ])
    const impacts = new Map([
      [5, ['beta', 'alpha']],
      [6, ['gamma']],
    ])
    const service = createLinkService({
      findWorkspace: () => workspace,
      listGithubItems: () => ({
        workspaceId: workspace.id,
        issues: [issue(1, 'Issue', 'See adr-1')],
        pullRequests: [pullRequest(5, 'PR 5', 'ADR-0001'), pullRequest(6, 'PR 6', 'ADR-0001')],
        lastSyncedAt: null,
        lastSyncStatus: null,
        offline: false,
        rateLimited: false,
      }),
      getClosingIssues: async (_id, pullNumber) => closing.get(pullNumber) ?? [],
      evaluateImpact: async (_id, pullNumber) => ({
        ...impact(impacts.get(pullNumber) ?? []),
        pullNumber,
      }),
      listAdrs: async () => ({ adrs: [adr('ADR-0001', 'One', [])] }),
    })

    const result = await service.resolve('workspace-1')
    expect(result.issues[0]).toMatchObject({
      closingPullRequestNumbers: [5, 6],
      impactedComponentIds: ['alpha', 'beta', 'gamma'],
    })
    const adrLink = result.issues[0]?.adrs[0]
    expect(adrLink?.routes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ via: 'body', references: ['adr-1'] }),
        expect.objectContaining({ via: 'pull-request', pullRequestNumbers: [5, 6] }),
      ]),
    )
  })

  it('rejects missing workspaces', async () => {
    const service = createLinkService({
      findWorkspace: () => undefined,
      listGithubItems: () => {
        throw new Error('unused')
      },
      getClosingIssues: async () => [],
      evaluateImpact: async () => impact([]),
      listAdrs: async () => ({ adrs: [] }),
    })

    await expect(service.resolve('missing')).rejects.toBeInstanceOf(WorkspaceNotFoundError)
  })
})
