import type { AelSpecView, GraphLayoutComputation } from '@shared-contracts/domain'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createInMemoryDatabase } from '../db/database'
import { createGraphLayoutCacheRepository } from '../db/repositories/graph-layout-cache'
import { createNodePositionRepository } from '../db/repositories/node-positions'
import { createWorkspaceRepository } from '../db/repositories/workspaces'
import {
  applyNodePositions,
  createGraphLayoutService,
  layoutInputHash,
  toLayoutInput,
} from './graph-layout-service'

const openDatabases: Array<{ close: () => void }> = []

afterEach(() => {
  for (const database of openDatabases.splice(0)) {
    database.close()
  }
})

function specView(ids: string[], reverse = false): AelSpecView {
  const components = ids.map((id) => ({
    id,
    title: id,
    statement: '',
    description: null,
    parent: null,
    external: false,
    runtime: null,
    visibility: null,
    forbids: [],
  }))
  return {
    workspaceId: 'workspace-1',
    status: 'ready',
    aelVersion: '0.3.0',
    supportedVersion: '0.3.0',
    errorCode: null,
    errorMessage: null,
    loadedAt: '2026-12-18T00:00:00.000Z',
    snapshot: {
      components: reverse ? [...components].reverse() : components,
      bindings: [],
      uses:
        ids.length > 1
          ? [
              {
                sourceComponentId: ids[0] as string,
                targetComponentId: ids[1] as string,
                purpose: null,
                via: [],
              },
            ]
          : [],
      invariants: [],
      flows: [],
    },
  }
}

function fakeComputation(input: Parameters<typeof layoutInputHash>[0]): GraphLayoutComputation {
  return {
    nodes: input.components.map((component, index) => ({
      componentId: component.id,
      x: index * 300,
      y: 0,
      width: 250,
      height: 124,
      parentId: component.parent,
    })),
    edges: input.edges.map((edge, index) => ({
      id: `${edge.sourceComponentId}->${edge.targetComponentId}`,
      sourceComponentId: edge.sourceComponentId,
      targetComponentId: edge.targetComponentId,
      points: [
        { x: index, y: 0 },
        { x: index + 1, y: 0 },
      ],
    })),
  }
}

function setup() {
  const database = createInMemoryDatabase()
  openDatabases.push(database)
  createWorkspaceRepository(database.db).create({
    id: 'workspace-1',
    localPath: '/tmp/archadia-layout',
    name: 'archadia',
    owner: null,
    issueIntegrationEnabled: false,
    createdAt: '2026-12-18T00:00:00.000Z',
    lastOpenedAt: '2026-12-18T00:00:00.000Z',
  })
  const repository = createGraphLayoutCacheRepository(database.db)
  const nodePositions = createNodePositionRepository(database.db)
  const computeLayout = vi.fn(async (input: Parameters<typeof layoutInputHash>[0]) =>
    fakeComputation(input),
  )
  let spec = specView(['renderer_fsd', 'orpc_bridge'])
  const service = createGraphLayoutService({
    repository,
    nodePositions,
    getSpec: async () => spec,
    computeLayout,
    now: () => new Date('2026-12-18T12:00:00.000Z'),
  })
  return {
    database,
    repository,
    nodePositions,
    computeLayout,
    service,
    setSpec: (next: AelSpecView) => {
      spec = next
    },
  }
}

describe('graph layout service and cache', () => {
  it('computes once for the same spec and reuses the persisted hash cache', async () => {
    const { service, computeLayout, database } = setup()

    const first = await service.layout('workspace-1', 'architecture')
    expect(computeLayout).toHaveBeenCalledTimes(1)
    expect(first.nodes).toHaveLength(2)
    expect(first.edges).toHaveLength(1)
    expect(first.graphHash).toMatch(/^[a-f0-9]{64}$/)

    const second = await service.layout('workspace-1', 'architecture')
    expect(computeLayout).toHaveBeenCalledTimes(1)
    expect(second).toEqual(first)

    const reloaded = createGraphLayoutService({
      repository: createGraphLayoutCacheRepository(database.db),
      nodePositions: createNodePositionRepository(database.db),
      getSpec: async () => specView(['renderer_fsd', 'orpc_bridge']),
      computeLayout,
    })
    await expect(reloaded.layout('workspace-1', 'architecture')).resolves.toEqual(first)
    expect(computeLayout).toHaveBeenCalledTimes(1)
  })

  it('recomputes when the spec input changes', async () => {
    const { service, computeLayout, setSpec } = setup()

    const first = await service.layout('workspace-1', 'architecture')
    setSpec(specView(['renderer_fsd', 'orpc_bridge', 'main_process']))
    const second = await service.layout('workspace-1', 'architecture')

    expect(computeLayout).toHaveBeenCalledTimes(2)
    expect(second.graphHash).not.toBe(first.graphHash)
    expect(second.nodes).toHaveLength(3)
  })

  it('hashes sorted inputs and ignores ordering differences', () => {
    const forward = toLayoutInput(specView(['renderer_fsd', 'orpc_bridge']))
    const reversed = toLayoutInput(specView(['renderer_fsd', 'orpc_bridge'], true))
    expect(layoutInputHash(forward, 'architecture')).toBe(layoutInputHash(reversed, 'architecture'))
  })

  it('moves descendants with their parent and reroutes edges incident to moved nodes', () => {
    const computation: GraphLayoutComputation = {
      nodes: [
        { componentId: 'external', x: 0, y: 100, width: 250, height: 124, parentId: null },
        { componentId: 'other', x: 0, y: 400, width: 250, height: 124, parentId: null },
        {
          componentId: 'main_process',
          x: 300,
          y: 100,
          width: 552,
          height: 188,
          parentId: null,
        },
        {
          componentId: 'child_a',
          x: 316,
          y: 148,
          width: 250,
          height: 124,
          parentId: 'main_process',
        },
      ],
      edges: [
        {
          id: 'external->main_process',
          sourceComponentId: 'external',
          targetComponentId: 'main_process',
          points: [
            { x: 250, y: 162 },
            { x: 300, y: 162 },
          ],
        },
        {
          id: 'main_process->child_a',
          sourceComponentId: 'main_process',
          targetComponentId: 'child_a',
          points: [
            { x: 300, y: 200 },
            { x: 316, y: 200 },
          ],
        },
        {
          id: 'external->other',
          sourceComponentId: 'external',
          targetComponentId: 'other',
          points: [
            { x: 250, y: 462 },
            { x: 0, y: 462 },
          ],
        },
      ],
    }

    const moved = applyNodePositions(computation, new Map([['main_process', { x: 500, y: 250 }]]))
    const byId = new Map(moved.nodes.map((node) => [node.componentId, node]))
    const parent = byId.get('main_process')
    const child = byId.get('child_a')
    expect(parent).toMatchObject({ x: 500, y: 250 })
    expect(child).toMatchObject({ x: 516, y: 298 })

    const parentEdge = moved.edges.find((edge) => edge.id === 'external->main_process')
    expect(parentEdge?.points).not.toEqual(computation.edges[0]?.points)
    expect(parentEdge?.points.at(-1)).toMatchObject({ x: 500 })
    expect(parentEdge?.points.at(-1)?.y).toBeGreaterThanOrEqual(250)
    expect(parentEdge?.points.at(-1)?.y).toBeLessThanOrEqual(438)

    const childEdge = moved.edges.find((edge) => edge.id === 'main_process->child_a')
    expect(childEdge?.points[0]).toMatchObject({ x: 500 })
    expect(childEdge?.points.at(-1)).toMatchObject({ x: 766 })
    expect(childEdge?.points.at(-1)?.y).toBeGreaterThanOrEqual(298)
    expect(childEdge?.points.at(-1)?.y).toBeLessThanOrEqual(422)
    for (const points of [parentEdge?.points ?? [], childEdge?.points ?? []]) {
      for (let index = 1; index < points.length; index += 1) {
        const previous = points[index - 1]
        const current = points[index]
        expect(previous && current).toBeTruthy()
        if (previous && current) {
          expect(previous.x === current.x || previous.y === current.y).toBe(true)
        }
      }
    }

    expect(moved.edges.find((edge) => edge.id === 'external->other')).toEqual(computation.edges[2])
  })

  it('shifts saved descendant positions when a parent is moved', async () => {
    const { service, setSpec } = setup()
    const base = specView(['main_process', 'child_a'])
    if (!base.snapshot) {
      throw new Error('Expected a ready snapshot')
    }
    setSpec({
      ...base,
      snapshot: {
        ...base.snapshot,
        components: base.snapshot.components.map((component) => ({
          ...component,
          parent: component.id === 'child_a' ? 'main_process' : null,
        })),
      },
    })

    await service.setNodePosition({
      workspaceId: 'workspace-1',
      mode: 'architecture',
      componentId: 'child_a',
      x: 500,
      y: 120,
    })
    const moved = await service.setNodePosition({
      workspaceId: 'workspace-1',
      mode: 'architecture',
      componentId: 'main_process',
      x: 100,
      y: 50,
    })

    expect(moved.nodes.find((node) => node.componentId === 'main_process')).toMatchObject({
      x: 100,
      y: 50,
    })
    expect(moved.nodes.find((node) => node.componentId === 'child_a')).toMatchObject({
      x: 600,
      y: 170,
    })
    const reloaded = await service.layout('workspace-1', 'architecture')
    expect(reloaded.nodes.find((node) => node.componentId === 'child_a')).toMatchObject({
      x: 600,
      y: 170,
    })
  })

  it('returns an empty layout for a workspace without a ready spec without calling the worker', async () => {
    const { service, computeLayout, setSpec } = setup()
    setSpec({
      ...specView([]),
      status: 'no-spec',
      snapshot: null,
    })

    await expect(service.layout('workspace-1', 'architecture')).resolves.toMatchObject({
      workspaceId: 'workspace-1',
      mode: 'architecture',
      nodes: [],
      edges: [],
    })
    expect(computeLayout).not.toHaveBeenCalled()
  })

  it('overlays saved drag positions on the layout and clears them on reset', async () => {
    const { service, nodePositions } = setup()
    const initial = await service.layout('workspace-1', 'architecture')
    const initialBridge = initial.nodes.find((node) => node.componentId === 'orpc_bridge')

    const saved = await service.setNodePosition({
      workspaceId: 'workspace-1',
      mode: 'architecture',
      componentId: 'orpc_bridge',
      x: 777,
      y: 333,
    })
    expect(saved.nodes.find((node) => node.componentId === 'orpc_bridge')).toMatchObject({
      x: 777,
      y: 333,
    })
    expect(saved.nodes.find((node) => node.componentId === 'renderer_fsd')).toMatchObject(
      initial.nodes.find((node) => node.componentId === 'renderer_fsd') ?? {},
    )

    const reloaded = await service.layout('workspace-1', 'architecture')
    expect(reloaded.nodes.find((node) => node.componentId === 'orpc_bridge')).toMatchObject({
      x: 777,
      y: 333,
    })

    await service.resetNodePositions('workspace-1', 'architecture')
    expect(nodePositions.list('workspace-1', 'architecture')).toEqual([])
    const reset = await service.layout('workspace-1', 'architecture')
    expect(reset.nodes.find((node) => node.componentId === 'orpc_bridge')).toMatchObject({
      x: initialBridge?.x ?? 0,
      y: initialBridge?.y ?? 0,
    })
  })

  it('builds dataflow nodes and consecutive step edges from flows', async () => {
    const { service, setSpec } = setup()
    setSpec({
      ...specView(['alpha', 'beta', 'gamma']),
      snapshot: {
        components: ['alpha', 'beta', 'gamma'].map((id) => ({
          id,
          title: id,
          statement: '',
          description: null,
          parent: null,
          external: false,
          runtime: null,
          visibility: null,
          forbids: [],
        })),
        bindings: [],
        uses: [],
        invariants: [],
        flows: [
          {
            id: 'flow-a',
            title: 'Flow A',
            statement: '',
            description: null,
            mode: 'pipeline',
            trigger: null,
            steps: [
              { target: { kind: 'operation', id: 'alpha::start' }, action: null },
              { target: { kind: 'operation', id: 'beta::work' }, action: null },
              { target: { kind: 'text', id: 'a note between steps' }, action: null },
              { target: { kind: 'operation', id: 'gamma::finish' }, action: null },
            ],
            preserves: [],
          },
          {
            id: 'flow-b',
            title: 'Flow B',
            statement: '',
            description: null,
            mode: 'pipeline',
            trigger: null,
            steps: [
              { target: { kind: 'operation', id: 'alpha::start' }, action: null },
              { target: { kind: 'operation', id: 'beta::retry' }, action: null },
            ],
            preserves: [],
          },
        ],
      },
    })

    const layout = await service.layout('workspace-1', 'dataflow')
    expect(layout.hasFlow).toBe(true)
    expect(layout.mode).toBe('dataflow')
    expect(layout.nodes.map((node) => node.componentId)).toEqual(['alpha', 'beta', 'gamma'])
    expect(
      layout.edges.map((edge) => `${edge.sourceComponentId}->${edge.targetComponentId}`),
    ).toEqual(['alpha->beta', 'beta->gamma'])
  })

  it('distinguishes a spec without flows in dataflow mode', async () => {
    const { service, computeLayout } = setup()

    await expect(service.layout('workspace-1', 'dataflow')).resolves.toMatchObject({
      workspaceId: 'workspace-1',
      mode: 'dataflow',
      hasFlow: false,
      nodes: [],
      edges: [],
    })
    expect(computeLayout).not.toHaveBeenCalled()
  })

  it('keeps positions for remaining ids and ignores removed ids when the spec changes', async () => {
    const { service, nodePositions, setSpec } = setup()
    await service.setNodePosition({
      workspaceId: 'workspace-1',
      mode: 'architecture',
      componentId: 'renderer_fsd',
      x: 500,
      y: 400,
    })

    setSpec(specView(['orpc_bridge']))
    const changed = await service.layout('workspace-1', 'architecture')
    expect(changed.nodes.map((node) => node.componentId)).toEqual(['orpc_bridge'])
    expect(nodePositions.list('workspace-1', 'architecture')).toContainEqual({
      componentId: 'renderer_fsd',
      x: 500,
      y: 400,
    })

    setSpec(specView(['renderer_fsd', 'orpc_bridge']))
    const restored = await service.layout('workspace-1', 'architecture')
    expect(restored.nodes.find((node) => node.componentId === 'renderer_fsd')).toMatchObject({
      x: 500,
      y: 400,
    })
  })
})
