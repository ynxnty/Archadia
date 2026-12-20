// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { UIEnvProvider } from '@/shared/config'
import { ArchNodeCard, type ArchNodeCardData } from './ArchNodeCard'

const node: ArchNodeCardData = {
  id: 'renderer_fsd',
  label: 'Renderer FSD',
  type: 'RENDERER',
  icon: 'layout',
  iconGradient: 'from-[#2B8B84] to-[#243D78]',
  tech: 'renderer_fsd',
  pathGlob: 'src/renderer/**',
  footerLeft: 'Presents the workspace cockpit.',
  footerRight: '0 forbids',
}

afterEach(() => {
  cleanup()
})

describe('ArchNodeCard', () => {
  it('renders component details and selection state', () => {
    const { rerender } = render(
      <UIEnvProvider initialSettings={{ theme: 'dark', motionEnabled: true }}>
        <ArchNodeCard node={node} />
      </UIEnvProvider>,
    )

    const card = screen.getByTestId('arch-node-renderer_fsd')
    expect(card.getAttribute('data-visual-state')).toBe('default')
    expect(screen.getByText('Renderer FSD')).toBeTruthy()
    expect(screen.getByText('src/renderer/**')).toBeTruthy()
    expect(screen.getByText('RENDERER')).toBeTruthy()

    rerender(
      <UIEnvProvider initialSettings={{ theme: 'dark', motionEnabled: true }}>
        <ArchNodeCard node={node} visualState="selected" />
      </UIEnvProvider>,
    )
    expect(screen.getByTestId('arch-node-renderer_fsd').getAttribute('data-visual-state')).toBe(
      'selected',
    )
    expect(screen.getByRole('button').getAttribute('aria-pressed')).toBe('true')
  })

  it('only shows the grab cursor when node dragging is enabled', () => {
    const { rerender } = render(
      <UIEnvProvider initialSettings={{ theme: 'dark', motionEnabled: true }}>
        <ArchNodeCard node={node} />
      </UIEnvProvider>,
    )

    const button = screen.getByRole('button')
    expect(button.getAttribute('data-draggable')).toBe('false')
    expect(button.className).toContain('cursor-pointer')
    expect(button.className).not.toContain('cursor-grab')

    rerender(
      <UIEnvProvider initialSettings={{ theme: 'dark', motionEnabled: true }}>
        <ArchNodeCard node={node} draggable />
      </UIEnvProvider>,
    )
    expect(button.getAttribute('data-draggable')).toBe('true')
    expect(button.className).toContain('cursor-grab')
    expect(button.className).toContain('active:cursor-grabbing')
    expect(button.className).not.toContain('cursor-pointer')
  })

  it('highlights impacted components with diff deltas and respects motion settings', () => {
    render(
      <UIEnvProvider initialSettings={{ theme: 'dark', motionEnabled: true }}>
        <ArchNodeCard node={node} impacted impactDelta={{ additions: 15, deletions: 3 }} />
      </UIEnvProvider>,
    )

    const card = screen.getByTestId('arch-node-renderer_fsd')
    expect(card.getAttribute('data-impacted')).toBe('true')
    expect(screen.getByTestId('arch-node-impact-delta-renderer_fsd').textContent).toContain(
      '+15 -3',
    )
    expect(screen.getByTestId('arch-node-impact-halo-renderer_fsd')).toBeTruthy()

    cleanup()
    render(
      <UIEnvProvider initialSettings={{ theme: 'dark', motionEnabled: false }}>
        <ArchNodeCard node={node} impacted impactDelta={{ additions: 15, deletions: 3 }} />
      </UIEnvProvider>,
    )
    expect(screen.getByTestId('arch-node-renderer_fsd').getAttribute('data-impacted')).toBe('true')
    expect(screen.queryByTestId('arch-node-impact-halo-renderer_fsd')).toBeNull()
  })
})
