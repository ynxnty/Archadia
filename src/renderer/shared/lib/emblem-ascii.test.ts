import { describe, expect, it } from 'vitest'
import {
  EMBLEM_ASCII_RAMP,
  EMBLEM_COLS,
  EMBLEM_GRID_CELLS,
  EMBLEM_ROWS,
  precomputeEmblemGrid,
  renderEmblemRows,
} from './emblem-ascii'

describe('emblem-ascii', () => {
  it('precomputes the same folded-ribbon grid deterministically', () => {
    const second = precomputeEmblemGrid()

    expect(EMBLEM_GRID_CELLS).toHaveLength(EMBLEM_COLS * EMBLEM_ROWS)
    expect(second).toEqual(EMBLEM_GRID_CELLS)
    expect(EMBLEM_GRID_CELLS.some((cell) => cell !== null)).toBe(true)
  })

  it('renders one cell per grid position with ramp characters and rgb colors', () => {
    const rows = renderEmblemRows({ phase: 0.35, isDark: false, motionEnabled: true })

    expect(rows).toHaveLength(EMBLEM_ROWS)
    expect(rows.every((row) => row.cells.length === EMBLEM_COLS)).toBe(true)

    const filled = rows.flatMap((row) => row.cells).filter((cell) => cell !== null)
    expect(filled.length).toBeGreaterThan(0)
    for (const cell of filled) {
      expect(EMBLEM_ASCII_RAMP).toContain(cell.ch)
      expect(cell.color).toMatch(/^rgb\(\d+,\d+,\d+\)$/)
    }
  })

  it('omits the moving sheen when animation is disabled', () => {
    const phaseA = renderEmblemRows({ phase: 0.35, isDark: true, motionEnabled: false })
    const withPointer = renderEmblemRows({
      phase: 0.35,
      isDark: true,
      motionEnabled: false,
      pointer: { x: 0, y: 0, active: false },
    })

    expect(withPointer).toEqual(phaseA)

    const staticRows = renderEmblemRows({ phase: 0.35, isDark: false, motionEnabled: false })
    const animatingRows = renderEmblemRows({ phase: 0.35, isDark: false, motionEnabled: true })
    expect(staticRows).not.toEqual(animatingRows)
  })
})
