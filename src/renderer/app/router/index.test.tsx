// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { UIEnvProvider } from '@/shared/config'
import { createAppRouter } from './index'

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
    workspace: {
      list: {
        queryOptions: () => ({
          queryKey: ['workspace', 'list'],
          queryFn: async () => [],
        }),
      },
    },
  },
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

  it('renders the workspace route with its workspace id', async () => {
    renderRoute('/workspaces/archadia')
    expect(await screen.findByRole('heading', { name: 'Workspace: archadia' })).toBeTruthy()
  })

  it('renders the github auth route', async () => {
    renderRoute('/github-auth')
    expect(await screen.findByRole('heading', { name: 'GitHub Authentication' })).toBeTruthy()
  })

  it('navigates from the unauthenticated workspace notice to the github auth page', async () => {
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
