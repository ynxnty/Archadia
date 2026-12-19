// @vitest-environment jsdom
import type { Workspace } from '@shared-contracts/domain'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { UIEnvProvider } from '@/shared/config'
import { WorkspaceHeader } from './WorkspaceHeader'

const workspace: Workspace = {
  id: 'ws-1',
  localPath: '/Users/alice/dev/acme/archadia',
  name: 'archadia',
  owner: 'acme',
  issueIntegrationEnabled: true,
  createdAt: '2026-12-18T00:00:00.000Z',
  lastOpenedAt: '2026-12-18T00:00:00.000Z',
}

afterEach(() => {
  cleanup()
})

function renderHeader(options: Partial<Parameters<typeof WorkspaceHeader>[0]> = {}) {
  const onModeChange = vi.fn()
  const onGoHome = vi.fn()
  render(
    <UIEnvProvider initialSettings={{ theme: 'dark', motionEnabled: true }}>
      <WorkspaceHeader
        workspace={workspace}
        branch="feature/very-long-branch-name-that-is-truncated-in-the-header"
        watcherConnected
        mode="spatial"
        onModeChange={onModeChange}
        onGoHome={onGoHome}
        {...options}
      />
    </UIEnvProvider>,
  )
  return { onModeChange, onGoHome }
}

describe('WorkspaceHeader', () => {
  it('shows organization, repository, truncated branch, and home action', () => {
    const { onGoHome } = renderHeader()

    expect(screen.getByText('acme/archadia')).toBeTruthy()
    const branch = screen.getByTestId('workspace-branch')
    expect(branch.textContent).toBe('feature/very-long-branch-name-that-is-truncated-in-the-header')
    expect(branch.className).toContain('truncate')
    expect(branch.className).toContain('max-w-[160px]')
    expect(screen.getByTestId('workspace-watcher-status').textContent).toContain('Watcher')

    fireEvent.click(screen.getByRole('button', { name: 'Return to Home Screen' }))
    expect(onGoHome).toHaveBeenCalledTimes(1)
  })

  it('switches between Spatial Canvas and Split-Pane IDE', () => {
    const { onModeChange } = renderHeader()

    expect(
      screen.getByRole('button', { name: 'Spatial Canvas' }).getAttribute('aria-pressed'),
    ).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Split-Pane IDE' }))
    expect(onModeChange).toHaveBeenCalledWith('ide')
  })

  it('renders a detached fallback when no branch is available', () => {
    renderHeader({ branch: null })
    expect(screen.getByTestId('workspace-branch').textContent).toBe('detached')
  })

  it('shows the workspace AEL Status pill', () => {
    renderHeader({ aelStatus: { status: 'violations', violationCount: 3 } })
    expect(screen.getByTestId('workspace-ael-status').textContent).toBe('3 violations')
  })
})
