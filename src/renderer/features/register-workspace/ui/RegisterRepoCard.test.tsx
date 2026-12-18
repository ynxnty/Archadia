// @vitest-environment jsdom
import type { RegisterWorkspaceResult, Workspace } from '@shared-contracts/domain'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { UIEnvProvider } from '@/shared/config'

const { rpcClient, listQueryOptions } = vi.hoisted(() => ({
  rpcClient: {
    workspace: {
      register: vi.fn(),
    },
    dialog: {
      pickFolder: vi.fn(),
    },
  },
  listQueryOptions: vi.fn(() => ({ queryKey: ['workspace', 'list'] })),
}))

vi.mock('@/shared/api', () => ({
  orpc: {
    workspace: {
      list: {
        queryOptions: listQueryOptions,
      },
    },
  },
  rpcClient,
}))

import { RegisterRepoCard } from './RegisterRepoCard'

const workspace: Workspace = {
  id: 'ws-1',
  localPath: '/Users/alice/dev/acme/archadia',
  name: 'archadia',
  owner: 'acme',
  issueIntegrationEnabled: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  lastOpenedAt: '2026-01-01T00:00:00.000Z',
}

function renderCard(
  options: {
    onRegistered?: (result: RegisterWorkspaceResult) => void
    onOpenWorkspace?: (workspace: Workspace) => void
    onCancel?: () => void
  } = {},
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <UIEnvProvider initialSettings={{ theme: 'light', motionEnabled: true }}>
        <RegisterRepoCard
          onRegistered={options.onRegistered}
          onOpenWorkspace={options.onOpenWorkspace}
          onCancel={options.onCancel}
        />
      </UIEnvProvider>
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  rpcClient.workspace.register.mockReset()
  rpcClient.dialog.pickFolder.mockReset()
})

describe('RegisterRepoCard', () => {
  it('browses for a path and registers a normalized repository with a toast', async () => {
    rpcClient.dialog.pickFolder.mockResolvedValue({
      path: '/Users/alice/dev/acme/archadia/packages/core',
    })
    rpcClient.workspace.register.mockResolvedValue({
      workspace,
      normalized: true,
      alreadyRegistered: false,
    } satisfies RegisterWorkspaceResult)
    const onRegistered = vi.fn()
    renderCard({ onRegistered })

    fireEvent.click(screen.getByRole('button', { name: /Browse/ }))
    await waitFor(() => {
      expect((screen.getByLabelText('Repository path') as HTMLInputElement).value).toBe(
        '/Users/alice/dev/acme/archadia/packages/core',
      )
    })

    fireEvent.click(screen.getByRole('button', { name: 'Add Workspace' }))
    await waitFor(() => {
      expect(rpcClient.workspace.register).toHaveBeenCalledWith({
        path: '/Users/alice/dev/acme/archadia/packages/core',
      })
    })
    expect(await screen.findByRole('status')).toHaveProperty(
      'textContent',
      'Registered acme/archadia · normalized to repository root',
    )
    expect(onRegistered).toHaveBeenCalledWith({
      workspace,
      normalized: true,
      alreadyRegistered: false,
    })
  })

  it('reports duplicate registration and opens the existing workspace', async () => {
    rpcClient.workspace.register.mockResolvedValue({
      workspace,
      normalized: false,
      alreadyRegistered: true,
    } satisfies RegisterWorkspaceResult)
    const onOpenWorkspace = vi.fn()
    renderCard({ onOpenWorkspace })

    fireEvent.change(screen.getByLabelText('Repository path'), {
      target: { value: '/Users/alice/dev/acme/archadia' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Add Workspace' }))

    expect(await screen.findByRole('status')).toHaveProperty(
      'textContent',
      'Already registered: acme/archadia',
    )
    expect(onOpenWorkspace).toHaveBeenCalledWith(workspace)
  })

  it('shows an error toast when the path is not a Git repository', async () => {
    rpcClient.workspace.register.mockRejectedValue({
      code: 'NOT_A_GIT_REPOSITORY',
      data: { reason: 'not-a-git-repository' },
    })
    renderCard()

    fireEvent.change(screen.getByLabelText('Repository path'), {
      target: { value: '/Users/alice/not-a-repo' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Add Workspace' }))

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Registration failed: not a Git repository',
    )
  })

  it('leaves the path unchanged when the folder dialog is canceled', async () => {
    rpcClient.dialog.pickFolder.mockResolvedValue({ path: null })
    renderCard()

    fireEvent.change(screen.getByLabelText('Repository path'), {
      target: { value: '~/dev/org/repo' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Browse/ }))

    await waitFor(() => {
      expect(rpcClient.dialog.pickFolder).toHaveBeenCalled()
    })
    expect((screen.getByLabelText('Repository path') as HTMLInputElement).value).toBe(
      '~/dev/org/repo',
    )
  })
})
