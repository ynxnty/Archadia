import { describe, expect, it } from 'vitest'
import { buildOrthogonalPath, pointsToPath } from './orthogonal-path'

describe('orthogonal path helpers', () => {
  it('builds a straight path for aligned endpoints', () => {
    expect(buildOrthogonalPath({ x: 0, y: 10 }, { x: 100, y: 10 })).toEqual({
      pathD: 'M 0 10 L 100 10',
      points: [
        { x: 0, y: 10 },
        { x: 100, y: 10 },
      ],
    })
  })

  it('routes between different rows through a vertical channel', () => {
    const result = buildOrthogonalPath({ x: 10, y: 10 }, { x: 210, y: 90 })
    expect(result.pathD).toContain('Q 110 10 110 18')
    expect(result.pathD).toContain('Q 110 90 118 90')
    expect(result.points[1]).toEqual({ x: 110, y: 10 })
  })

  it('renders layout polyline points with rounded corners', () => {
    const path = pointsToPath([
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
    ])
    expect(path).toContain('M 0 0')
    expect(path).toContain('Q 100 0 100 8')
    expect(path.endsWith('L 100 100')).toBe(true)
  })
})
