import type {
  AelSpecView,
  GithubPullRequestFiles,
  PullRequestImpactEvaluation,
  Workspace,
} from '@shared-contracts/domain'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { WorkspaceNotFoundError } from './errors'
import { createImpactService, type ImpactEvaluationWorkerInput } from './impact-service'

const openDatabases: Array<{ close: () => void }> = []

afterEach(() => {
  for (const database of openDatabases.splice(0)) {
    database.close()
  }
})

const workspace: Workspace = {
  id: 'workspace-1',
  localPath: '/tmp/archadia-impact',
  name: 'archadia',
  owner: 'acme',
  issueIntegrationEnabled: true,
  createdAt: '2026-12-18T00:00:00.000Z',
  lastOpenedAt: '2026-12-18T00:00:00.000Z',
}

function specView(): AelSpecView {
  return {
    workspaceId: 'workspace-1',
    status: 'ready',
    aelVersion: '0.3.0',
    supportedVersion: '0.3.0',
    errorCode: null,
    errorMessage: null,
    loadedAt: '2026-12-18T00:00:00.000Z',
    snapshot: {
      components: [],
      bindings: [
        {
          componentId: 'renderer_fsd',
          owns: ['src/renderer/**'],
          packages: [],
          ownPurposes: {},
        },
      ],
      uses: [],
      invariants: [],
      flows: [],
    },
  }
}

function githubFiles(): GithubPullRequestFiles {
  return {
    workspaceId: 'workspace-1',
    pullNumber: 12,
    files: [
      {
        filename: 'src/renderer/app.tsx',
        previousFilename: null,
        status: 'modified',
        additions: 3,
        deletions: 1,
        changes: 4,
      },
      {
        filename: 'README.md',
        previousFilename: null,
        status: 'modified',
        additions: 2,
        deletions: 0,
        changes: 2,
      },
    ],
    exceedsFileLimit: false,
  }
}

describe('impact service', () => {
  it('fetches PR files, sends the current spec and root path to the worker, and returns impact', async () => {
    const evaluate = vi.fn(
      async (input: ImpactEvaluationWorkerInput): Promise<PullRequestImpactEvaluation> => ({
        impactedComponents: [
          {
            componentId: 'renderer_fsd',
            fileCount: 1,
            additions: 3,
            deletions: 1,
            files: input.files.slice(0, 1),
          },
        ],
        unmappedFiles: input.files.slice(1),
      }),
    )
    const service = createImpactService({
      findWorkspace: (id) => (id === workspace.id ? workspace : undefined),
      getSpec: async () => specView(),
      getPullRequestFiles: async () => githubFiles(),
      evaluate,
    })

    const result = await service.evaluatePullRequest('workspace-1', 12)

    expect(evaluate).toHaveBeenCalledWith({
      rootPath: '/tmp/archadia-impact',
      snapshot: specView().snapshot,
      files: [
        {
          filename: 'src/renderer/app.tsx',
          previousFilename: null,
          status: 'modified',
          additions: 3,
          deletions: 1,
        },
        {
          filename: 'README.md',
          previousFilename: null,
          status: 'modified',
          additions: 2,
          deletions: 0,
        },
      ],
    })
    expect(result).toMatchObject({
      workspaceId: 'workspace-1',
      pullNumber: 12,
      exceedsFileLimit: false,
      impactedComponents: [
        { componentId: 'renderer_fsd', fileCount: 1, additions: 3, deletions: 1 },
      ],
      unmappedFiles: [{ filename: 'README.md' }],
    })
  })

  it('uses an empty snapshot when the workspace has no ready AEL spec and propagates file limits', async () => {
    const evaluate = vi.fn(async () => ({ impactedComponents: [], unmappedFiles: [] }))
    const service = createImpactService({
      findWorkspace: () => workspace,
      getSpec: async () => ({
        ...specView(),
        status: 'no-spec',
        snapshot: null,
      }),
      getPullRequestFiles: async () => ({
        ...githubFiles(),
        exceedsFileLimit: true,
      }),
      evaluate,
    })

    await service.evaluatePullRequest('workspace-1', 12)

    expect(evaluate).toHaveBeenCalledWith(
      expect.objectContaining({
        snapshot: { components: [], bindings: [], uses: [], invariants: [], flows: [] },
      }),
    )
  })

  it('throws a typed not found error for a missing workspace', async () => {
    const service = createImpactService({
      findWorkspace: () => undefined,
      getSpec: async () => {
        throw new Error('not called')
      },
      getPullRequestFiles: async () => {
        throw new Error('not called')
      },
      evaluate: async () => ({ impactedComponents: [], unmappedFiles: [] }),
    })
    await expect(service.evaluatePullRequest('missing', 1)).rejects.toBeInstanceOf(
      WorkspaceNotFoundError,
    )
  })
})
