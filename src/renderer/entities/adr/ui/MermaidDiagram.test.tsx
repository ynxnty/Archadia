// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { UIEnvProvider } from '@/shared/config'

const mermaidMock = vi.hoisted(() => ({
  initialize: vi.fn(),
  render: vi.fn(async (_id: string, source: string) => ({
    svg: `<svg data-testid="mermaid-svg"><text>${source}</text></svg>`,
  })),
}))

vi.mock('mermaid', () => ({ default: mermaidMock }))

import { AdrDiagramView } from './AdrDiagramView'
import { MermaidDiagram } from './MermaidDiagram'

afterEach(() => {
  cleanup()
  mermaidMock.initialize.mockClear()
  mermaidMock.render.mockClear()
})

describe('Mermaid diagram rendering', () => {
  it('renders supported sequence diagrams with the custom SVG instead of Mermaid.js', () => {
    render(
      <UIEnvProvider initialSettings={{ theme: 'dark', motionEnabled: true }}>
        <AdrDiagramView
          block={{
            index: 0,
            kind: 'sequence',
            source: 'sequenceDiagram\nA->>B: hi',
            supported: true,
            unsupportedSyntax: [],
            sequence: {
              actors: [
                { id: 'A', label: 'A' },
                { id: 'B', label: 'B' },
              ],
              steps: [{ from: 'A', to: 'B', label: 'hi' }],
            },
          }}
        />
      </UIEnvProvider>,
    )

    expect(screen.getByTestId('adr-diagram-0').getAttribute('data-renderer')).toBe('sequence-svg')
    expect(screen.getByTestId('sequence-diagram-svg')).toBeTruthy()
    expect(mermaidMock.render).not.toHaveBeenCalled()
  })

  it('switches to Mermaid.js for unsupported sequence syntax with mock theme variables', async () => {
    render(
      <UIEnvProvider initialSettings={{ theme: 'dark', motionEnabled: true }}>
        <AdrDiagramView
          block={{
            index: 1,
            kind: 'sequence',
            source: 'sequenceDiagram\nloop retry\nA->>B: hi\nend',
            supported: false,
            unsupportedSyntax: ['loop', 'end'],
            sequence: null,
          }}
        />
      </UIEnvProvider>,
    )

    expect(screen.getByTestId('adr-diagram-1').getAttribute('data-renderer')).toBe('mermaid')
    await waitFor(() => {
      expect(screen.getByTestId('mermaid-diagram')).toBeTruthy()
    })
    expect(mermaidMock.initialize).toHaveBeenCalledWith(
      expect.objectContaining({
        theme: 'base',
        themeVariables: expect.objectContaining({
          lineColor: '#BBE9F4',
          labelBoxBkgColor: '#030508',
        }),
      }),
    )
    expect(mermaidMock.render).toHaveBeenCalledWith(
      expect.stringContaining('archadia-mermaid-'),
      'sequenceDiagram\nloop retry\nA->>B: hi\nend',
    )
  })

  it('renders other Mermaid diagram kinds and falls back on render errors', async () => {
    mermaidMock.render.mockRejectedValueOnce(new Error('parse error'))
    render(
      <UIEnvProvider initialSettings={{ theme: 'light', motionEnabled: true }}>
        <MermaidDiagram source="graph TD\n A --> B" />
      </UIEnvProvider>,
    )

    expect(await screen.findByTestId('mermaid-diagram-fallback')).toBeTruthy()
    expect(mermaidMock.initialize).toHaveBeenCalledWith(
      expect.objectContaining({
        themeVariables: expect.objectContaining({ lineColor: '#2B8B84' }),
      }),
    )
  })
})
