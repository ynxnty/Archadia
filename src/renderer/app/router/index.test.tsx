// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { UIEnvProvider } from '@/shared/config'
import { createAppRouter } from './index'

const { routerState } = vi.hoisted(() => ({
  routerState: {
    workspaces: [] as Array<{
      id: string
      localPath: string
      name: string
      owner: string | null
      issueIntegrationEnabled: boolean
      createdAt: string
      lastOpenedAt: string
    }>,
  },
}))

vi.mock('@/shared/api', () => ({
  orpc: {
    app: {
      version: {
        queryOptions: () => ({
          queryKey: ['app', 'version'],
          queryFn: async () => '1.2.3',
        }),
      },
      updates: {
        check: {
          queryOptions: () => ({
            queryKey: ['app', 'updates', 'check'],
            queryFn: async () => ({
              status: 'up-to-date' as const,
              currentVersion: '1.2.3',
              latestVersion: '1.2.3',
              releaseUrl: 'https://github.com/ynxnty/Archadia/releases/tag/v1.2.3',
              checkedAt: '2026-12-18T00:00:00.000Z',
            }),
          }),
        },
      },
    },
    auth: {
      status: {
        queryOptions: () => ({
          queryKey: ['auth', 'status'],
          queryFn: async () => ({
            authenticated: false,
            method: 'unauthenticated' as const,
            keyringAvailable: true,
            pat: { configured: false, storage: null },
            ghCli: { available: true, authenticated: false },
          }),
        }),
      },
    },
    github: {
      list: {
        queryOptions: ({ input }: { input: { id: string } }) => ({
          queryKey: [['github', 'list'], { input }],
          queryFn: async () => ({
            workspaceId: input.id,
            issues: [],
            pullRequests: [],
            lastSyncedAt: null,
            lastSyncStatus: null,
            offline: false,
            rateLimited: false,
          }),
        }),
      },
      openPullRequestCounts: {
        queryOptions: () => ({
          queryKey: [['github', 'openPullRequestCounts'], {}],
          queryFn: async () => [],
        }),
      },
    },
    ael: {
      spec: {
        queryOptions: ({ input }: { input: { id: string } }) => ({
          queryKey: [['ael', 'spec'], { input }],
          queryFn: async () => ({
            workspaceId: input.id,
            status: 'no-spec' as const,
            aelVersion: null,
            supportedVersion: '0.3.0',
            errorCode: null,
            errorMessage: null,
            loadedAt: '2026-12-18T00:00:00.000Z',
            snapshot: null,
          }),
        }),
      },
      status: {
        queryOptions: ({ input }: { input: { id: string } }) => ({
          queryKey: [['ael', 'status'], { input }],
          queryFn: async () => ({
            workspaceId: input.id,
            status: 'valid' as const,
            violationCount: 0,
            aelVersion: '0.3.0',
            supportedVersion: '0.3.0',
            errorCode: null,
            errorMessage: null,
            checkedAt: '2026-12-18T00:00:00.000Z',
          }),
        }),
      },
    },
    graph: {
      layout: {
        queryOptions: ({ input }: { input: { id: string; mode: string } }) => ({
          queryKey: [['graph', 'layout'], { input }],
          queryFn: async () => ({
            workspaceId: input.id,
            mode: input.mode,
            graphHash: '0'.repeat(64),
            hasFlow: false,
            nodes: [],
            edges: [],
          }),
        }),
      },
    },
    impact: {
      pullRequest: {
        queryOptions: ({ input }: { input: { id: string; number: number } }) => ({
          queryKey: [['impact', 'pullRequest'], { input }],
          queryFn: async () => ({
            workspaceId: input.id,
            pullNumber: input.number,
            exceedsFileLimit: false,
            impactedComponents: [],
            unmappedFiles: [],
          }),
        }),
      },
    },
    links: {
      resolve: {
        queryOptions: ({ input }: { input: { id: string } }) => ({
          queryKey: [['links', 'resolve'], { input }],
          queryFn: async () => ({
            workspaceId: input.id,
            pullRequests: [],
            issues: [],
            adrs: [],
          }),
        }),
      },
    },
    componentLinks: {
      adrComponents: {
        queryOptions: ({ input }: { input: { id: string; adrId: string } }) => ({
          queryKey: [['componentLinks', 'adrComponents'], { input }],
          queryFn: async () => ({
            workspaceId: input.id,
            adrId: input.adrId,
            components: [],
            warnings: [],
          }),
        }),
      },
      componentAdrs: {
        queryOptions: ({ input }: { input: { id: string; componentId: string } }) => ({
          queryKey: [['componentLinks', 'componentAdrs'], { input }],
          queryFn: async () => ({
            workspaceId: input.id,
            componentId: input.componentId,
            adrs: [],
          }),
        }),
      },
    },
    adr: {
      directory: {
        queryOptions: ({ input }: { input: { id: string } }) => ({
          queryKey: [['adr', 'directory'], { input }],
          queryFn: async () => ({
            workspaceId: input.id,
            configuredDirectory: null,
            detectedDirectory: 'docs/adr',
            directory: 'docs/adr',
          }),
        }),
      },
      list: {
        queryOptions: ({ input }: { input: { id: string } }) => ({
          queryKey: [['adr', 'list'], { input }],
          queryFn: async () => ({
            workspaceId: input.id,
            directory: 'docs/adr',
            adrs: [],
          }),
        }),
      },
      detail: {
        queryOptions: ({ input }: { input: { id: string; adrId: string } }) => ({
          queryKey: [['adr', 'detail'], { input }],
          queryFn: async () => {
            throw new Error(`ADR not mocked: ${input.adrId}`)
          },
        }),
      },
    },
    workspace: {
      list: {
        queryOptions: () => ({
          queryKey: ['workspace', 'list'],
          queryFn: async () => routerState.workspaces,
        }),
      },
      currentBranch: {
        queryOptions: ({ input }: { input: { id: string } }) => ({
          queryKey: ['workspace', 'currentBranch', input.id],
          queryFn: async () => ({ branch: 'main' }),
        }),
      },
    },
  },
  useWorkspaceWatch: () => ({ connected: true }),
  rpcClient: {
    app: {
      updates: {
        check: async () => ({
          status: 'up-to-date' as const,
          currentVersion: '1.2.3',
          latestVersion: '1.2.3',
          releaseUrl: 'https://github.com/ynxnty/Archadia/releases/tag/v1.2.3',
          checkedAt: '2026-12-18T00:00:00.000Z',
        }),
      },
    },
    auth: {
      setPat: async () => {
        throw new Error('not mocked')
      },
      removePat: async () => {
        throw new Error('not mocked')
      },
    },
    github: {
      sync: async ({ input }: { input: { id: string } }) => ({
        workspaceId: input.id,
        status: 'synced' as const,
        attemptedAt: '2026-12-18T00:00:00.000Z',
        lastSyncedAt: '2026-12-18T00:00:00.000Z',
      }),
    },
    adr: {
      setDirectory: async ({ input }: { input: { id: string } }) => ({
        workspaceId: input.id,
        configuredDirectory: null,
        detectedDirectory: 'docs/adr',
        directory: 'docs/adr',
      }),
    },
    workspace: {
      register: async () => {
        throw new Error('not mocked')
      },
      remove: async () => ({ removed: true }),
    },
    dialog: {
      pickFolder: async () => ({ path: null }),
    },
  },
}))

beforeAll(() => {
  window.scrollTo = vi.fn()
})

function renderRoute(initialPath: string) {
  const router = createAppRouter({
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  })
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  render(
    <QueryClientProvider client={queryClient}>
      <UIEnvProvider initialSettings={{ theme: 'light', motionEnabled: true }}>
        <RouterProvider router={router} />
      </UIEnvProvider>
    </QueryClientProvider>,
  )

  return router
}

afterEach(() => {
  cleanup()
  routerState.workspaces = []
  document.documentElement.classList.remove('dark')
  delete document.documentElement.dataset.theme
  document.documentElement.style.colorScheme = ''
})

describe('app router', () => {
  it('renders the home route at /', async () => {
    renderRoute('/')
    expect(await screen.findByRole('heading', { name: 'Workspace がまだありません' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Archadia' })).toBeTruthy()
  })

  it('renders the workspace cockpit header with organization, repository, and branch', async () => {
    routerState.workspaces = [
      {
        id: 'archadia',
        localPath: '/tmp/archadia',
        name: 'archadia',
        owner: 'archadia-fixture',
        issueIntegrationEnabled: true,
        createdAt: '2026-12-18T00:00:00.000Z',
        lastOpenedAt: '2026-12-18T00:00:00.000Z',
      },
    ]
    renderRoute('/workspaces/archadia')
    expect(await screen.findByText('archadia-fixture/archadia')).toBeTruthy()
    expect((await screen.findByTestId('workspace-branch')).textContent).toBe('main')
    expect(screen.getByRole('button', { name: 'Return to Home Screen' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Spatial Canvas' })).toBeTruthy()
  })

  it('renders the github auth route', async () => {
    renderRoute('/github-auth')
    expect(await screen.findByRole('heading', { name: 'GitHub Authentication' })).toBeTruthy()
  })

  it('navigates from the unauthenticated workspace notice to the github auth page', async () => {
    routerState.workspaces = [
      {
        id: 'archadia',
        localPath: '/tmp/archadia',
        name: 'archadia',
        owner: 'archadia-fixture',
        issueIntegrationEnabled: true,
        createdAt: '2026-12-18T00:00:00.000Z',
        lastOpenedAt: '2026-12-18T00:00:00.000Z',
      },
    ]
    renderRoute('/workspaces/archadia')
    const notice = await screen.findByRole('heading', { name: 'GitHub に未認証です' })
    expect(notice).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'GitHub 認証画面を開く' }))
    expect(await screen.findByRole('heading', { name: 'GitHub Authentication' })).toBeTruthy()
  })

  it('navigates to the github auth page from the home top bar', async () => {
    renderRoute('/')
    const authButton = await screen.findByRole('button', {
      name: 'GitHub Authentication settings',
    })
    fireEvent.click(authButton)
    expect(await screen.findByRole('heading', { name: 'GitHub Authentication' })).toBeTruthy()
  })

  it('toggles the home theme with the keyboard shortcut', async () => {
    renderRoute('/')
    await screen.findByRole('heading', { name: 'Workspace がまだありません' })

    fireEvent.keyDown(window, { key: 'L', metaKey: true, shiftKey: true })

    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })
})
