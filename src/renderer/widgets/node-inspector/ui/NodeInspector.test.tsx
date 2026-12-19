// @vitest-environment jsdom
import type { AelComponent, AelImplBinding, AelInvariant } from '@shared-contracts/domain'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { UIEnvProvider } from '@/shared/config'
import { NodeInspector } from './NodeInspector'

const component: AelComponent = {
  id: 'renderer_fsd',
  title: 'Renderer FSD',
  statement: 'Presents the workspace cockpit.',
  description: 'Owns the FSD layers under src/renderer.',
  parent: null,
  external: false,
  runtime: 'electron_renderer',
  visibility: null,
  forbids: ['main_process'],
}

const binding: AelImplBinding = {
  componentId: 'renderer_fsd',
  owns: ['src/renderer/**'],
  packages: [],
  ownPurposes: {},
}

const invariants: AelInvariant[] = [
  {
    id: 'renderer_import_isolation',
    title: 'Renderer import isolation',
    statement: 'Renderer source files never import Electron or Main modules.',
    category: 'safety',
    scope: ['renderer_fsd'],
  },
]

afterEach(() => {
  cleanup()
})

describe('NodeInspector', () => {
  it('shows component metadata, owns paths, invariants, and link placeholders', () => {
    render(
      <UIEnvProvider initialSettings={{ theme: 'dark', motionEnabled: true }}>
        <NodeInspector
          component={component}
          binding={binding}
          invariants={invariants}
          onClose={() => undefined}
        />
      </UIEnvProvider>,
    )

    expect(screen.getByTestId('component-inspector')).toBeTruthy()
    expect(screen.getByText('Renderer FSD')).toBeTruthy()
    expect(screen.getByText('RENDERER · renderer_fsd')).toBeTruthy()
    expect(screen.getByTestId('component-inspector-description').textContent).toContain(
      'Owns the FSD layers',
    )
    expect(screen.getByTestId('component-inspector-owns').textContent).toContain('src/renderer/**')
    expect(
      screen.getByTestId('component-inspector-invariant-renderer_import_isolation').textContent,
    ).toContain('Renderer import isolation')
    expect(screen.getByTestId('component-inspector-related-prs').textContent).toContain(
      'Linked PRs',
    )
    expect(screen.getByTestId('component-inspector-related-adrs').textContent).toContain(
      'Linked ADRs',
    )
  })

  it('closes via the close button', () => {
    const onClose = vi.fn()
    render(
      <UIEnvProvider initialSettings={{ theme: 'light', motionEnabled: true }}>
        <NodeInspector
          component={component}
          binding={binding}
          invariants={invariants}
          onClose={onClose}
        />
      </UIEnvProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Close Component Inspector' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
