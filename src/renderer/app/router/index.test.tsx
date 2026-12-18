// @vitest-environment jsdom
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { UIEnvProvider } from '@/shared/config'
import { createAppRouter } from './index'

beforeAll(() => {
  window.scrollTo = vi.fn()
})

function renderRoute(initialPath: string) {
  const router = createAppRouter({
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  })

  render(
    <UIEnvProvider initialSettings={{ theme: 'light', motionEnabled: true }}>
      <RouterProvider router={router} />
    </UIEnvProvider>,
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
    expect(await screen.findByRole('heading', { name: 'Archadia' })).toBeTruthy()
  })

  it('renders the workspace route with its workspace id', async () => {
    renderRoute('/workspaces/archadia')
    expect(await screen.findByRole('heading', { name: 'Workspace: archadia' })).toBeTruthy()
  })

  it('renders the github auth route', async () => {
    renderRoute('/github-auth')
    expect(await screen.findByRole('heading', { name: 'GitHub Authentication' })).toBeTruthy()
  })

  it('navigates from home to a workspace route', async () => {
    const router = renderRoute('/')

    const link = await screen.findByRole('link', { name: 'Open workspace' })
    fireEvent.click(link)

    expect(await screen.findByRole('heading', { name: 'Workspace: demo' })).toBeTruthy()
    expect(router.state.location.pathname).toBe('/workspaces/demo')
  })
})
