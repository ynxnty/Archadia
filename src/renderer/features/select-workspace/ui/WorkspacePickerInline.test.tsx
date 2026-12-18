// @vitest-environment jsdom
import type { Workspace } from '@shared-contracts/domain'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { UIEnvProvider } from '@/shared/config'
import { WorkspacePickerInline } from './WorkspacePickerInline'

const workspaces: Workspace[] = [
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

function renderPicker(
  options: {
    onOpenWorkspace?: (workspace: Workspace) => void
    onUnregisterWorkspace?: (workspace: Workspace) => void
  } = {},
) {
  const onOpenWorkspace = options.onOpenWorkspace ?? vi.fn()
  const onUnregisterWorkspace = options.onUnregisterWorkspace ?? vi.fn()

  return render(
    <UIEnvProvider initialSettings={{ theme: 'light', motionEnabled: true }}>
      <WorkspacePickerInline
        workspaces={workspaces}
        onOpenWorkspace={onOpenWorkspace}
        onUnregisterWorkspace={onUnregisterWorkspace}
      />
    </UIEnvProvider>,
  )
}

afterEach(() => {
  cleanup()
})

describe('WorkspacePickerInline', () => {
  it('filters workspaces by name and opens the focused workspace', () => {
    const onOpenWorkspace = vi.fn()
    renderPicker({ onOpenWorkspace })

    expect(screen.getAllByText('acme/archadia').length).toBeGreaterThan(0)
    fireEvent.change(screen.getByLabelText('Filter workspaces'), {
      target: { value: 'local' },
    })

    expect(screen.queryByText('acme/archadia')).toBeNull()
    expect(screen.getAllByText('payment-core').length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('button', { name: 'Open payment-core ->' }))
    expect(onOpenWorkspace).toHaveBeenCalledWith(workspaces[1])
  })

  it('shows an empty filtered message and unregisters the focused workspace', () => {
    const onUnregisterWorkspace = vi.fn()
    renderPicker({ onUnregisterWorkspace })

    fireEvent.change(screen.getByLabelText('Filter workspaces'), {
      target: { value: 'missing' },
    })
    expect(screen.getByText(/No workspaces match/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Open / })).toBeNull()

    fireEvent.change(screen.getByLabelText('Filter workspaces'), {
      target: { value: '' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Unregister Workspace/ }))
    expect(onUnregisterWorkspace).toHaveBeenCalledWith(workspaces[0])
  })
})
