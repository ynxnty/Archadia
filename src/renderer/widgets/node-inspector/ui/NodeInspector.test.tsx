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

  it('shows touched files, unmapped files, and linked PRs for the component', () => {
    const onSelectPullRequest = vi.fn()
    render(
      <UIEnvProvider initialSettings={{ theme: 'dark', motionEnabled: true }}>
        <NodeInspector
          component={component}
          binding={binding}
          invariants={invariants}
          activePullRequest={{
            number: 2,
            impact: {
              workspaceId: 'ws-1',
              pullNumber: 2,
              exceedsFileLimit: false,
              impactedComponents: [
                {
                  componentId: 'renderer_fsd',
                  fileCount: 1,
                  additions: 15,
                  deletions: 3,
                  files: [
                    {
                      filename: 'src/renderer/app/index.tsx',
                      previousFilename: null,
                      status: 'modified',
                      additions: 15,
                      deletions: 3,
                    },
                  ],
                },
              ],
              unmappedFiles: [
                {
                  filename: 'README.md',
                  previousFilename: null,
                  status: 'modified',
                  additions: 2,
                  deletions: 1,
                },
              ],
            },
          }}
          linkedPullRequests={[{ number: 2, title: 'Render architecture nodes' }]}
          onSelectPullRequest={onSelectPullRequest}
          onClose={() => undefined}
        />
      </UIEnvProvider>,
    )

    expect(screen.getByTestId('component-inspector-active-pr').textContent).toContain(
      'PR #2 Touched Files',
    )
    const touchedFile = screen.getByTestId('component-inspector-pr-file-src/renderer/app/index.tsx')
    expect(touchedFile.textContent).toContain('src/renderer/app/index.tsx')
    expect(touchedFile.textContent).toContain('+15 -3')
    expect(screen.getByTestId('component-inspector-unmapped').textContent).toContain('README.md')

    const linkedPr = screen.getByTestId('component-inspector-linked-pr-2')
    expect(linkedPr.textContent).toContain('PR #2')
    expect(linkedPr.textContent).toContain('Render architecture nodes')
    fireEvent.click(linkedPr)
    expect(onSelectPullRequest).toHaveBeenCalledWith(2)
  })

  it('lists linked ADRs and opens one from the inspector', () => {
    const onOpenAdr = vi.fn()
    render(
      <UIEnvProvider initialSettings={{ theme: 'dark', motionEnabled: true }}>
        <NodeInspector
          component={component}
          binding={binding}
          invariants={invariants}
          linkedAdrs={[
            { id: 'ADR-0001', title: 'Record architecture decisions', status: 'accepted' },
          ]}
          onOpenAdr={onOpenAdr}
          onClose={() => undefined}
        />
      </UIEnvProvider>,
    )

    const adrButton = screen.getByTestId('component-inspector-linked-adr-ADR-0001')
    expect(adrButton.textContent).toContain('ADR-0001')
    expect(adrButton.textContent).toContain('Record architecture decisions')
    fireEvent.click(adrButton)
    expect(onOpenAdr).toHaveBeenCalledWith('ADR-0001')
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
