// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { UIEnvProvider } from '@/shared/config'

const { versionQueryOptions } = vi.hoisted(() => ({
  versionQueryOptions: vi.fn(() => ({
    queryKey: ['app', 'version'],
    queryFn: async () => '1.2.3',
  })),
}))

vi.mock('@/shared/api', () => ({
  orpc: {
    app: {
      version: {
        queryOptions: versionQueryOptions,
      },
    },
  },
}))

import { HomePage } from './HomePage'

function renderHome(options: { motionEnabled?: boolean; onRegisterWorkspace?: () => void } = {}) {
  const { motionEnabled = true, onRegisterWorkspace } = options
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <UIEnvProvider initialSettings={{ theme: 'light', motionEnabled }}>
        <HomePage onRegisterWorkspace={onRegisterWorkspace} />
      </UIEnvProvider>
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  versionQueryOptions.mockClear()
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
})
