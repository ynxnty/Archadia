import type { GraphLayoutNode, GraphLayoutPoint } from '@shared-contracts/domain'
import { describe, expect, it } from 'vitest'
import { computeArchitectureLayout } from './architecture'

const EPSILON = 0.01

function containsPoint(node: GraphLayoutNode, point: GraphLayoutPoint): boolean {
  const withinX = point.x >= node.x - EPSILON && point.x <= node.x + node.width + EPSILON
  const withinY = point.y >= node.y - EPSILON && point.y <= node.y + node.height + EPSILON
  const onVerticalEdge =
    (Math.abs(point.x - node.x) <= EPSILON ||
      Math.abs(point.x - (node.x + node.width)) <= EPSILON) &&
    withinY
  const onHorizontalEdge =
    (Math.abs(point.y - node.y) <= EPSILON ||
      Math.abs(point.y - (node.y + node.height)) <= EPSILON) &&
    withinX
  return (withinX && withinY && (onVerticalEdge || onHorizontalEdge)) || false
}

function isOnBoundary(node: GraphLayoutNode, point: GraphLayoutPoint): boolean {
  return containsPoint(node, point)
}

function rectanglesOverlap(left: GraphLayoutNode, right: GraphLayoutNode): boolean {
  const separatedX =
    left.x + left.width <= right.x + EPSILON || right.x + right.width <= left.x + EPSILON
  const separatedY =
    left.y + left.height <= right.y + EPSILON || right.y + right.height <= left.y + EPSILON
  return !separatedX && !separatedY
}

function edgeIntersectsNodeInterior(
  from: GraphLayoutPoint,
  to: GraphLayoutPoint,
  node: GraphLayoutNode,
): boolean {
  const left = node.x + 1
  const right = node.x + node.width - 1
  const top = node.y + 1
  const bottom = node.y + node.height - 1
  const minX = Math.min(from.x, to.x)
  const maxX = Math.max(from.x, to.x)
  const minY = Math.min(from.y, to.y)
  const maxY = Math.max(from.y, to.y)
  const overlapsX = maxX > left && minX < right
  const overlapsY = maxY > top && minY < bottom
  return overlapsX && overlapsY
}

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
    expect(main.width).toBeGreaterThan(250)
    expect(main.height).toBeGreaterThan(124)
    for (const child of [childA, childB]) {
      expect(child.x).toBeGreaterThanOrEqual(main.x)
      expect(child.y).toBeGreaterThanOrEqual(main.y)
      expect(child.x + child.width).toBeLessThanOrEqual(main.x + main.width)
      expect(child.y + child.height).toBeLessThanOrEqual(main.y + main.height)
    }
    expect(rectanglesOverlap(childA, childB)).toBe(false)
    for (const leaf of [renderer, bridge]) {
      expect(rectanglesOverlap(main, leaf)).toBe(false)
    }

    const edge = result.edges.find(
      (candidate) =>
        candidate.sourceComponentId === 'renderer_fsd' &&
        candidate.targetComponentId === 'orpc_bridge',
    )
    expect(edge).toBeDefined()
    expect(edge?.points.length).toBeGreaterThanOrEqual(2)

    for (const candidate of result.edges) {
      const sourceNode = byId.get(candidate.sourceComponentId)
      const targetNode = byId.get(candidate.targetComponentId)
      expect(sourceNode && targetNode).toBeTruthy()
      const firstPoint = candidate.points[0]
      const lastPoint = candidate.points[candidate.points.length - 1]
      expect(firstPoint && lastPoint).toBeTruthy()
      if (sourceNode && targetNode && firstPoint && lastPoint) {
        expect(isOnBoundary(sourceNode, firstPoint)).toBe(true)
        expect(isOnBoundary(targetNode, lastPoint)).toBe(true)
      }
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

  it('routes cross-hierarchy edges around cards and attaches endpoints to node boundaries', async () => {
    const result = await computeArchitectureLayout({
      components: [
        { id: 'renderer_fsd', parent: null },
        { id: 'orpc_bridge', parent: null },
        { id: 'external', parent: null },
        { id: 'main_process', parent: null },
        { id: 'child_a', parent: 'main_process' },
        { id: 'child_b', parent: 'main_process' },
        { id: 'child_c', parent: 'main_process' },
      ],
      edges: [
        { sourceComponentId: 'renderer_fsd', targetComponentId: 'orpc_bridge' },
        { sourceComponentId: 'orpc_bridge', targetComponentId: 'main_process' },
        { sourceComponentId: 'main_process', targetComponentId: 'child_a' },
        { sourceComponentId: 'child_a', targetComponentId: 'child_b' },
        { sourceComponentId: 'renderer_fsd', targetComponentId: 'child_b' },
        { sourceComponentId: 'child_c', targetComponentId: 'external' },
        { sourceComponentId: 'external', targetComponentId: 'child_a' },
      ],
    })
    const byId = new Map(result.nodes.map((node) => [node.componentId, node]))
    const parentIds = new Set(
      result.nodes
        .map((node) => node.parentId)
        .filter((parentId): parentId is string => parentId !== null),
    )
    const leafNodes = result.nodes.filter((node) => !parentIds.has(node.componentId))

    for (const edge of result.edges) {
      const source = byId.get(edge.sourceComponentId)
      const target = byId.get(edge.targetComponentId)
      const first = edge.points[0]
      const last = edge.points[edge.points.length - 1]
      expect(source && target && first && last).toBeTruthy()
      if (!source || !target || !first || !last) {
        continue
      }
      expect(isOnBoundary(source, first)).toBe(true)
      expect(isOnBoundary(target, last)).toBe(true)
      for (let index = 1; index < edge.points.length; index += 1) {
        const previous = edge.points[index - 1]
        const current = edge.points[index]
        expect(previous && current).toBeTruthy()
        if (!previous || !current) {
          continue
        }
        expect(previous.x === current.x || previous.y === current.y).toBe(true)
        for (const leaf of leafNodes) {
          if (
            leaf.componentId === edge.sourceComponentId ||
            leaf.componentId === edge.targetComponentId
          ) {
            continue
          }
          expect(edgeIntersectsNodeInterior(previous, current, leaf)).toBe(false)
        }
      }
    }

    for (const parent of result.nodes.filter((node) => parentIds.has(node.componentId))) {
      expect(parent.width).toBeGreaterThan(250)
      for (const child of result.nodes.filter((node) => node.parentId === parent.componentId)) {
        expect(child.x).toBeGreaterThanOrEqual(parent.x)
        expect(child.y).toBeGreaterThanOrEqual(parent.y)
        expect(child.x + child.width).toBeLessThanOrEqual(parent.x + parent.width)
        expect(child.y + child.height).toBeLessThanOrEqual(parent.y + parent.height)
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
