// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { UIEnvProvider } from '@/shared/config'
import { SequenceDiagramSVG, sequenceLabelWidth, visualWidth } from './SequenceDiagramSVG'

afterEach(() => {
  cleanup()
})

describe('SequenceDiagramSVG', () => {
  it('calculates full-width label width for CJK text', () => {
    expect(visualWidth('変更')).toBeGreaterThan(visualWidth('ab'))
    expect(visualWidth('変更')).toBe(22)
    expect(visualWidth('ab')).toBe(12.8)
    expect(sequenceLabelWidth('短い')).toBe(124)
    expect(sequenceLabelWidth('a'.repeat(80))).toBe(310)
  })

  it('renders actors, labels, and self-messages for light and dark themes', () => {
    const actors = [
      { id: 'W', label: 'Watcher' },
      { id: 'U', label: 'UtilityProcess' },
      { id: 'A', label: 'ael CLI' },
    ]
    const steps = [
      { from: 'W', to: 'U', label: '.ael/** 変更 (デバウンス後)' },
      { from: 'U', to: 'A', label: 'ael map --json' },
      { from: 'U', to: 'U', label: 'Zod で検証' },
    ]

    render(
      <UIEnvProvider initialSettings={{ theme: 'light', motionEnabled: true }}>
        <SequenceDiagramSVG actors={actors} steps={steps} />
      </UIEnvProvider>,
    )

    const svg = screen.getByTestId('sequence-diagram-svg')
    expect(svg.getAttribute('viewBox')).toBe('0 0 600 236')
    expect(screen.getByText('Watcher')).toBeTruthy()
    expect(screen.getByText('.ael/** 変更 (デバウンス後)')).toBeTruthy()
    expect(screen.getByText('Zod で検証')).toBeTruthy()
    expect(svg.querySelectorAll('line')).toHaveLength(5)

    cleanup()
    render(
      <UIEnvProvider initialSettings={{ theme: 'dark', motionEnabled: false }}>
        <SequenceDiagramSVG actors={actors} steps={steps} />
      </UIEnvProvider>,
    )
    expect(screen.getByText('Watcher').getAttribute('fill')).toBe('#F0F9FC')
    expect(
      screen.getByTestId('sequence-diagram-svg').querySelectorAll('[class*="animate-flow-dash"]')
        .length,
    ).toBe(0)
  })
})
