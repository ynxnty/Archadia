import { describe, expect, it } from 'vitest'
import { computeArchitectureLayout } from './architecture'

const input = {
  components: [
    { id: 'renderer_fsd', parent: null },
    { id: 'orpc_bridge', parent: null },
    { id: 'main_process', parent: null },
    { id: 'child_a', parent: 'main_process' },
    { id: 'child_b', parent: 'main_process' },
  ],
  edges: [
    { sourceComponentId: 'renderer_fsd', targetComponentId: 'orpc_bridge' },
    { sourceComponentId: 'orpc_bridge', targetComponentId: 'main_process' },
    { sourceComponentId: 'main_process', targetComponentId: 'child_a' },
    { sourceComponentId: 'child_a', targetComponentId: 'child_b' },
  ],
}

describe('architecture layout', () => {
  it('is deterministic for the same input and independent of input order', async () => {
    const first = await computeArchitectureLayout(input)
    const shuffled = await computeArchitectureLayout({
      components: [...input.components].reverse(),
      edges: [...input.edges].reverse(),
    })

    expect(shuffled).toEqual(first)
    expect(first.nodes.map((node) => node.componentId)).toEqual([
      'main_process',
      'child_a',
      'child_b',
      'orpc_bridge',
      'renderer_fsd',
    ])
  })

  it('places nodes left-to-right with orthogonal edge routes and nested parent nodes', async () => {
    const result = await computeArchitectureLayout(input)
    const byId = new Map(result.nodes.map((node) => [node.componentId, node]))

    const renderer = byId.get('renderer_fsd')
    const bridge = byId.get('orpc_bridge')
    const main = byId.get('main_process')
    const childA = byId.get('child_a')
    const childB = byId.get('child_b')
    expect(renderer && bridge && main && childA && childB).toBeTruthy()
    if (!renderer || !bridge || !main || !childA || !childB) {
      return
    }

    expect(renderer.x).toBeLessThan(bridge.x)
    expect(bridge.x).toBeLessThan(main.x)
    expect(childA).toMatchObject({
      width: 250,
      height: 124,
      parentId: 'main_process',
    })
    expect(childB.parentId).toBe('main_process')
    expect(childA.x).toBeGreaterThanOrEqual(main.x)
    expect(childA.y).toBeGreaterThanOrEqual(main.y)

    const edge = result.edges.find(
      (candidate) =>
        candidate.sourceComponentId === 'renderer_fsd' &&
        candidate.targetComponentId === 'orpc_bridge',
    )
    expect(edge).toBeDefined()
    expect(edge?.points.length).toBeGreaterThanOrEqual(2)

    for (const candidate of result.edges) {
      for (let index = 1; index < candidate.points.length; index += 1) {
        const previous = candidate.points[index - 1]
        const current = candidate.points[index]
        expect(previous && current).toBeTruthy()
        if (previous && current) {
          expect(previous.x === current.x || previous.y === current.y).toBe(true)
        }
      }
    }
  })

  it('returns an empty layout for an empty input', async () => {
    await expect(computeArchitectureLayout({ components: [], edges: [] })).resolves.toEqual({
      nodes: [],
      edges: [],
    })
  })
})
