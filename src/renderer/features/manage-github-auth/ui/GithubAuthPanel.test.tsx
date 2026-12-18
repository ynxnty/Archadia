// @vitest-environment jsdom
import type { GithubAuthStatus } from '@shared-contracts/domain'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { UIEnvProvider } from '@/shared/config'

const mocks = vi.hoisted(() => ({
  statusQueryOptions: vi.fn(),
  setPat: vi.fn(),
  removePat: vi.fn(),
}))

vi.mock('@/shared/api', () => ({
  orpc: {
    auth: {
      status: {
        queryOptions: mocks.statusQueryOptions,
      },
    },
  },
  rpcClient: {
    auth: {
      setPat: mocks.setPat,
      removePat: mocks.removePat,
    },
  },
}))

import { GithubAuthPanel } from './GithubAuthPanel'

const SECRET_PAT = 'github_pat_component_secret_12345'

const unauthenticatedStatus: GithubAuthStatus = {
  authenticated: false,
  method: 'unauthenticated',
  keyringAvailable: true,
  pat: { configured: false, storage: null },
  ghCli: { available: true, authenticated: false },
}

let currentStatus: GithubAuthStatus = unauthenticatedStatus

function renderPanel() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <UIEnvProvider initialSettings={{ theme: 'light', motionEnabled: true }}>
        <GithubAuthPanel />
      </UIEnvProvider>
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  currentStatus = unauthenticatedStatus
  mocks.statusQueryOptions.mockReset()
  mocks.setPat.mockReset()
  mocks.removePat.mockReset()
})

describe('GithubAuthPanel', () => {
  it('registers a PAT and shows the authenticated PAT state without echoing the token', async () => {
    mocks.statusQueryOptions.mockImplementation(() => ({
      queryKey: ['auth', 'status'],
      queryFn: async () => currentStatus,
    }))
    mocks.setPat.mockImplementation(async ({ token }: { token: string }) => {
      expect(token).toBe(SECRET_PAT)
      currentStatus = {
        authenticated: true,
        method: 'pat',
        keyringAvailable: true,
        pat: { configured: true, storage: 'keychain' },
        ghCli: { available: true, authenticated: false },
      }
      return currentStatus
    })

    renderPanel()

    expect(await screen.findByRole('heading', { name: 'Unauthenticated' })).toBeTruthy()
    expect(screen.getByText('Not logged in')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Register PAT'), {
      target: { value: SECRET_PAT },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save PAT' }))

    expect(await screen.findByRole('heading', { name: 'Authenticated via PAT' })).toBeTruthy()
    expect(mocks.setPat).toHaveBeenCalledWith({ token: SECRET_PAT })
    expect(await screen.findByRole('status')).toHaveProperty(
      'textContent',
      'PAT encrypted and saved via safeStorage',
    )
    expect(screen.getByText('Registered · encrypted')).toBeTruthy()
    expect(document.body.textContent).not.toContain(SECRET_PAT)
  })

  it('shows the keyring fallback banner and deletes a memory-only PAT', async () => {
    currentStatus = {
      authenticated: true,
      method: 'pat',
      keyringAvailable: false,
      pat: { configured: true, storage: 'memory' },
      ghCli: { available: true, authenticated: false },
    }
    mocks.statusQueryOptions.mockImplementation(() => ({
      queryKey: ['auth', 'status'],
      queryFn: async () => currentStatus,
    }))
    mocks.removePat.mockImplementation(async () => {
      currentStatus = {
        authenticated: false,
        method: 'unauthenticated',
        keyringAvailable: false,
        pat: { configured: false, storage: null },
        ghCli: { available: true, authenticated: false },
      }
      return currentStatus
    })

    renderPanel()

    expect(
      await screen.findByText(
        'OS キーリングが利用できません（safeStorage.isEncryptionAvailable() === false）',
      ),
    ).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Authenticated via PAT' })).toBeTruthy()
    expect(screen.getByText('Memory only')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Delete PAT' }))

    expect(await screen.findByRole('heading', { name: 'Unauthenticated' })).toBeTruthy()
    expect(mocks.removePat).toHaveBeenCalledWith({})
    expect(await screen.findByText('PAT deleted · now unauthenticated')).toBeTruthy()
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Authenticated via PAT' })).toBeNull()
    })
  })

  it('reports when gh CLI is missing and accepts a PAT as fallback', async () => {
    currentStatus = {
      authenticated: false,
      method: 'unauthenticated',
      keyringAvailable: true,
      pat: { configured: false, storage: null },
      ghCli: { available: false, authenticated: false },
    }
    mocks.statusQueryOptions.mockImplementation(() => ({
      queryKey: ['auth', 'status'],
      queryFn: async () => currentStatus,
    }))

    renderPanel()

    expect(await screen.findByText('Not found')).toBeTruthy()
    expect(screen.getByText(/`gh` が見つかりませんでした/)).toBeTruthy()
    expect(screen.getByLabelText('Register PAT')).toBeTruthy()
  })
})
