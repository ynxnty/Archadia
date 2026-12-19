// @vitest-environment jsdom
import type { UpdateCheckResult, Workspace } from '@shared-contracts/domain'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { UIEnvProvider } from '@/shared/config'

const {
  versionQueryOptions,
  updatesQueryOptions,
  authStatusQueryOptions,
  openPullRequestCountsQueryOptions,
  aelStatusQueryOptions,
  listQueryOptions,
  listWorkspaces,
  refreshUpdateResult,
  rpcClient,
} = vi.hoisted(() => {
  let updateResult: UpdateCheckResult = {
    status: 'up-to-date',
    currentVersion: '1.2.3',
    latestVersion: '1.2.3',
    releaseUrl: 'https://github.com/ynxnty/Archadia/releases/tag/v1.2.3',
    checkedAt: '2026-12-18T00:00:00.000Z',
  }

  return {
    versionQueryOptions: vi.fn(() => ({
      queryKey: ['app', 'version'],
      queryFn: async () => '1.2.3',
    })),
    updatesQueryOptions: vi.fn(() => ({
      queryKey: ['app', 'updates', 'check'],
      queryFn: async () => updateResult,
    })),
    refreshUpdateResult: (next: UpdateCheckResult) => {
      updateResult = next
    },
    authStatusQueryOptions: vi.fn(() => ({
      queryKey: ['auth', 'status'],
      queryFn: async () => ({
        authenticated: false,
        method: 'unauthenticated' as const,
        keyringAvailable: true,
        pat: { configured: false, storage: null },
        ghCli: { available: true, authenticated: false },
      }),
    })),
    openPullRequestCountsQueryOptions: vi.fn(() => ({
      queryKey: ['github', 'openPullRequestCounts'],
      queryFn: async () => [{ workspaceId: 'ws-1', openPullRequestCount: 4 }],
    })),
    aelStatusQueryOptions: vi.fn(({ input }: { input: { id: string } }) => ({
      queryKey: ['ael', 'status', input.id],
      queryFn: async () => ({
        workspaceId: input.id,
        status: input.id === 'ws-1' ? ('valid' as const) : ('violations' as const),
        violationCount: input.id === 'ws-1' ? 0 : 2,
        aelVersion: '0.3.0',
        supportedVersion: '0.3.0',
        errorCode: null,
        errorMessage: null,
        checkedAt: '2026-12-18T00:00:00.000Z',
      }),
    })),
    listQueryOptions: vi.fn(() => ({
      queryKey: ['workspace', 'list'],
      queryFn: () => listWorkspaces(),
    })),
    listWorkspaces: vi.fn(async (): Promise<Workspace[]> => []),
    rpcClient: {
      app: {
        updates: {
          check: vi.fn(async (): Promise<UpdateCheckResult> => updateResult),
        },
      },
      workspace: {
        remove: vi.fn(async () => ({ removed: true })),
        register: vi.fn(async () => {
          throw new Error('not mocked')
        }),
      },
      dialog: {
        pickFolder: vi.fn(async (): Promise<{ path: string | null }> => ({ path: null })),
      },
    },
  }
})

vi.mock('@/shared/api', () => ({
  orpc: {
    app: {
      version: {
        queryOptions: versionQueryOptions,
      },
      updates: {
        check: {
          queryOptions: updatesQueryOptions,
        },
      },
    },
    auth: {
      status: {
        queryOptions: authStatusQueryOptions,
      },
    },
    github: {
      openPullRequestCounts: {
        queryOptions: openPullRequestCountsQueryOptions,
      },
    },
    ael: {
      status: {
        queryOptions: aelStatusQueryOptions,
      },
    },
    workspace: {
      list: {
        queryOptions: listQueryOptions,
      },
    },
  },
  rpcClient,
}))

import { HomePage } from './HomePage'

const sampleWorkspaces: Workspace[] = [
  {
    id: 'ws-1',
    localPath: '/Users/alice/dev/acme/archadia',
    name: 'archadia',
    owner: 'acme',
    issueIntegrationEnabled: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    lastOpenedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ws-2',
    localPath: '/Users/alice/dev/local/payment-core',
    name: 'payment-core',
    owner: null,
    issueIntegrationEnabled: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    lastOpenedAt: '2026-01-01T00:00:00.000Z',
  },
]

function renderHome(
  options: {
    motionEnabled?: boolean
    onRegisterWorkspace?: () => void
    onOpenWorkspace?: (workspace: Workspace) => void
    onOpenAuth?: () => void
  } = {},
) {
  const { motionEnabled = true, onRegisterWorkspace, onOpenWorkspace, onOpenAuth } = options
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <UIEnvProvider initialSettings={{ theme: 'light', motionEnabled }}>
        <HomePage
          onRegisterWorkspace={onRegisterWorkspace}
          onOpenWorkspace={onOpenWorkspace}
          onOpenAuth={onOpenAuth}
        />
      </UIEnvProvider>
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  versionQueryOptions.mockClear()
  updatesQueryOptions.mockClear()
  refreshUpdateResult({
    status: 'up-to-date',
    currentVersion: '1.2.3',
    latestVersion: '1.2.3',
    releaseUrl: 'https://github.com/ynxnty/Archadia/releases/tag/v1.2.3',
    checkedAt: '2026-12-18T00:00:00.000Z',
  })
  rpcClient.app.updates.check.mockClear()
  authStatusQueryOptions.mockClear()
  aelStatusQueryOptions.mockClear()
  listWorkspaces.mockResolvedValue([])
  rpcClient.workspace.remove.mockClear()
  rpcClient.workspace.register.mockClear()
  rpcClient.dialog.pickFolder.mockClear()
})

describe('HomePage', () => {
  it('renders the hero, top bar with app.version, and the empty workspace state', async () => {
    renderHome()

    expect(screen.getByRole('heading', { name: 'Archadia' })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Archadia' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Workspace がまだありません' })).toBeTruthy()
    expect(await screen.findByRole('button', { name: /v1\.2\.3/ })).toBeTruthy()
  })

  it('uses app.version in the version popover', async () => {
    renderHome()

    const versionButton = await screen.findByRole('button', { name: /v1\.2\.3/ })
    fireEvent.click(versionButton)

    expect(screen.getByRole('dialog').textContent).toContain('Version: v1.2.3 (unsigned preview)')
  })

  it('invokes the register callback from the empty state action', () => {
    const onRegisterWorkspace = vi.fn()
    renderHome({ onRegisterWorkspace })

    fireEvent.click(screen.getByRole('button', { name: /Register Local Clone/ }))
    expect(onRegisterWorkspace).toHaveBeenCalledTimes(1)
  })

  it('opens the registration dialog and browses for a folder', async () => {
    rpcClient.dialog.pickFolder.mockResolvedValue({ path: '/tmp/archadia-fixture' })
    renderHome()

    fireEvent.click(screen.getByRole('button', { name: /Register Local Clone/ }))
    const dialog = screen.getByRole('dialog', { name: 'Register Local Git Clone' })
    expect(dialog).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /Browse/ }))
    await waitFor(() => {
      expect((screen.getByLabelText('Repository path') as HTMLInputElement).value).toBe(
        '/tmp/archadia-fixture',
      )
    })
    expect(rpcClient.dialog.pickFolder).toHaveBeenCalledWith({})
  })

  it('toggles motion from the footer control', () => {
    renderHome()

    const motionToggle = screen.getByRole('button', { name: /Motion: ON/ })
    fireEvent.click(motionToggle)

    expect(screen.getByRole('button', { name: /Motion: Static/ })).toBeTruthy()
  })

  it('renders a static hero when motion is disabled', async () => {
    const { container } = renderHome({ motionEnabled: false })

    expect(container.querySelectorAll('animate')).toHaveLength(0)
    expect(await screen.findByRole('button', { name: /Motion: Static/ })).toBeTruthy()
    await waitFor(() => expect(document.querySelector('.animate-pop-in')).toBeNull())
  })

  it('lists workspaces and filters them by name or local path', async () => {
    listWorkspaces.mockResolvedValue(sampleWorkspaces)
    const onOpenWorkspace = vi.fn()
    renderHome({ onOpenWorkspace })

    expect(await screen.findByText('acme/archadia')).toBeTruthy()
    expect(screen.getByText('payment-core')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Filter workspaces'), {
      target: { value: 'payment' },
    })
    expect(screen.queryByText('acme/archadia')).toBeNull()
    expect(screen.getByText('payment-core')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /^Recent:.*payment-core/ }))
    expect(onOpenWorkspace).toHaveBeenCalledWith(sampleWorkspaces[1])
  })

  it('shows each workspace AEL Status in the workspace list', async () => {
    listWorkspaces.mockResolvedValue(sampleWorkspaces)
    renderHome()

    await expect(screen.findByTestId('workspace-ael-status-ws-1')).resolves.toHaveProperty(
      'textContent',
      'Valid',
    )
    expect(screen.getByTestId('workspace-ael-status-ws-2').textContent).toBe('2 violations')
  })

  it('opens the workspace picker from the open action', async () => {
    listWorkspaces.mockResolvedValue(sampleWorkspaces)
    renderHome()

    await screen.findByText('acme/archadia')
    fireEvent.click(screen.getByRole('button', { name: /Open Archadia Workspace/ }))

    expect(screen.getByRole('dialog', { name: 'Select Workspace Folder' })).toBeTruthy()
    expect(screen.getByText('Workspace Preview')).toBeTruthy()
  })

  it('shows the release link when an update is available and forces a manual check', async () => {
    refreshUpdateResult({
      status: 'update-available',
      currentVersion: '1.2.3',
      latestVersion: '1.4.0',
      releaseUrl: 'https://github.com/ynxnty/Archadia/releases/tag/v1.4.0',
      checkedAt: '2026-12-18T00:00:00.000Z',
    })
    rpcClient.app.updates.check.mockResolvedValue({
      status: 'up-to-date',
      currentVersion: '1.2.3',
      latestVersion: '1.2.3',
      releaseUrl: 'https://github.com/ynxnty/Archadia/releases/tag/v1.2.3',
      checkedAt: '2026-12-18T00:01:00.000Z',
    })
    renderHome()

    fireEvent.click(await screen.findByRole('button', { name: /v1\.2\.3/ }))
    const releaseLink = screen.getByRole('link', { name: 'View release v1.4.0 on GitHub' })
    expect(releaseLink.getAttribute('href')).toBe(
      'https://github.com/ynxnty/Archadia/releases/tag/v1.4.0',
    )

    fireEvent.click(screen.getByRole('button', { name: /Check for Updates/ }))
    await waitFor(() => {
      expect(rpcClient.app.updates.check).toHaveBeenCalledWith({ force: true })
    })
    expect(await screen.findByText('Checked GitHub Releases · v1.2.3 is latest')).toBeTruthy()
  })

  it('shows the auth status chip and opens the auth settings callback', async () => {
    const onOpenAuth = vi.fn()
    renderHome({ onOpenAuth })

    const authButton = await screen.findByRole('button', {
      name: 'GitHub Authentication settings',
    })
    expect(authButton.textContent).toContain('Unauthenticated')
    fireEvent.click(authButton)
    expect(onOpenAuth).toHaveBeenCalledTimes(1)
  })

  it('unregisters a workspace and shows a toast', async () => {
    listWorkspaces.mockResolvedValue(sampleWorkspaces)
    renderHome()

    await screen.findByText('acme/archadia')
    fireEvent.click(screen.getByRole('button', { name: 'Unregister acme/archadia' }))

    await waitFor(() => {
      expect(rpcClient.workspace.remove).toHaveBeenCalledWith({ id: 'ws-1' })
    })
    expect(await screen.findByRole('status')).toHaveProperty(
      'textContent',
      'Unregistered acme/archadia',
    )
  })
})
