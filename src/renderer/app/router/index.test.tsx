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

  it('toggles the home theme with the keyboard shortcut', async () => {
    renderRoute('/')
    await screen.findByRole('heading', { name: 'Workspace がまだありません' })

    fireEvent.keyDown(window, { key: 'L', metaKey: true, shiftKey: true })

    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })
})
