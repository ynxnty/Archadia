import '@xyflow/react/dist/style.css'
import type {
  GraphLayoutComputation,
  GraphLayoutNode,
  GraphLayoutPoint,
} from '@shared-contracts/domain'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  applyNodeChanges,
  type EdgeTypes,
  MarkerType,
  type NodeTypes,
  type OnNodesChange,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  useViewport,
} from '@xyflow/react'
import { Maximize2, Minus, Plus, RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { type ArchNodeCardData, buildArchNodeCardDataMap } from '@/entities/arch-node'
import {
  buildImpactedComponentMap,
  computeImpactedEdgeIds,
  type ImpactedComponentDelta,
  usePrImpactOverlayStore,
} from '@/features/pr-impact-overlay'
import { orpc, rpcClient } from '@/shared/api'
import { useUIEnv } from '@/shared/config'
import { buildOrthogonalPath } from '@/shared/lib'
import { NodeInspector } from '@/widgets/node-inspector'
import {
  type CanvasViewportScope,
  useArchitectureCanvasStore,
} from '../model/architecture-canvas-store'
import { useNodeDragMode } from '../model/use-node-drag-mode'
import { ArchitectureEdge, type ArchitectureFlowEdge } from './ArchitectureEdge'
import { type ArchitectureGroupFlowNode, ArchitectureGroupNode } from './ArchitectureGroupNode'
import { type ArchitectureFlowNode, ArchitectureNode } from './ArchitectureNode'
import { ArchitectureNodeDragModeContext } from './architecture-node-drag-mode-context'
import { CanvasStatePanel } from './CanvasStatePanel'

const NODE_TYPES = {
  architecture: ArchitectureNode,
  'architecture-group': ArchitectureGroupNode,
} satisfies NodeTypes

type ArchitectureCanvasFlowNode = ArchitectureFlowNode | ArchitectureGroupFlowNode

function absoluteNodePosition(
  node: ArchitectureCanvasFlowNode,
  nodes: readonly ArchitectureCanvasFlowNode[],
): { x: number; y: number } {
  const nodesById = new Map(nodes.map((candidate) => [candidate.id, candidate]))
  let x = node.position.x
  let y = node.position.y
  let parentId = node.parentId
  while (parentId) {
    const parent = nodesById.get(parentId)
    if (!parent) {
      break
    }
    x += parent.position.x
    y += parent.position.y
    parentId = parent.parentId
  }
  return { x, y }
}

const BOUNDARY_EPSILON = 1

function isPointOnRectBoundary(
  rect: { x: number; y: number; width: number; height: number },
  point: GraphLayoutPoint,
): boolean {
  const withinX =
    point.x >= rect.x - BOUNDARY_EPSILON && point.x <= rect.x + rect.width + BOUNDARY_EPSILON
  const withinY =
    point.y >= rect.y - BOUNDARY_EPSILON && point.y <= rect.y + rect.height + BOUNDARY_EPSILON
  const onVerticalEdge =
    (Math.abs(point.x - rect.x) <= BOUNDARY_EPSILON ||
      Math.abs(point.x - (rect.x + rect.width)) <= BOUNDARY_EPSILON) &&
    withinY
  const onHorizontalEdge =
    (Math.abs(point.y - rect.y) <= BOUNDARY_EPSILON ||
      Math.abs(point.y - (rect.y + rect.height)) <= BOUNDARY_EPSILON) &&
    withinX
  return withinX && withinY && (onVerticalEdge || onHorizontalEdge)
}

function currentAbsoluteNodes(
  nodes: readonly ArchitectureCanvasFlowNode[],
): Map<string, { x: number; y: number }> {
  const nodesById = new Map(nodes.map((node) => [node.id, node]))
  const absolute = new Map<string, { x: number; y: number }>()
  const resolve = (nodeId: string, seen = new Set<string>()): { x: number; y: number } => {
    const cached = absolute.get(nodeId)
    if (cached) {
      return cached
    }
    const node = nodesById.get(nodeId)
    if (!node || seen.has(nodeId)) {
      return { x: 0, y: 0 }
    }
    seen.add(nodeId)
    const parent = node.parentId ? resolve(node.parentId, seen) : { x: 0, y: 0 }
    const position = { x: parent.x + node.position.x, y: parent.y + node.position.y }
    absolute.set(nodeId, position)
    return position
  }
  for (const node of nodes) {
    resolve(node.id)
  }
  return absolute
}

function liveEdgePoints(
  edgePoints: readonly GraphLayoutPoint[],
  source: GraphLayoutNode,
  target: GraphLayoutNode,
  sourcePosition: { x: number; y: number },
  targetPosition: { x: number; y: number },
): GraphLayoutPoint[] {
  const sourceRect = { ...source, ...sourcePosition }
  const targetRect = { ...target, ...targetPosition }
  const first = edgePoints[0]
  const last = edgePoints[edgePoints.length - 1]
  if (
    first &&
    last &&
    edgePoints.length >= 2 &&
    isPointOnRectBoundary(sourceRect, first) &&
    isPointOnRectBoundary(targetRect, last)
  ) {
    return [...edgePoints]
  }
  const sourceCenterY = sourceRect.y + sourceRect.height / 2
  const targetCenterY = targetRect.y + targetRect.height / 2
  const targetIsRight = targetRect.x + targetRect.width / 2 >= sourceRect.x + sourceRect.width / 2
  const start = targetIsRight
    ? { x: sourceRect.x + sourceRect.width, y: sourceCenterY }
    : { x: sourceRect.x, y: sourceCenterY }
  const end = targetIsRight
    ? { x: targetRect.x, y: targetCenterY }
    : { x: targetRect.x + targetRect.width, y: targetCenterY }
  return buildOrthogonalPath(start, end).points
}
const EDGE_TYPES = { architecture: ArchitectureEdge } satisfies EdgeTypes

export function buildFlowNodes(
  layout: GraphLayoutComputation,
  nodeDataById: ReadonlyMap<string, ArchNodeCardData>,
  selectedComponentId: string | null,
  impactedDeltaById: ReadonlyMap<string, ImpactedComponentDelta>,
  overlayActive: boolean,
): ArchitectureCanvasFlowNode[] {
  const layoutNodeById = new Map(layout.nodes.map((node) => [node.componentId, node]))
  const parentIds = new Set(
    layout.nodes
      .map((node) => node.parentId)
      .filter((parentId): parentId is string => parentId !== null),
  )
  return layout.nodes.map((node) => {
    const archNode = nodeDataById.get(node.componentId) ?? {
      id: node.componentId,
      label: node.componentId,
      type: 'COMPONENT',
      icon: 'parser',
      iconGradient: 'from-[#2B8B84] to-[#243D78]',
      tech: node.componentId,
      pathGlob: '',
      footerLeft: '',
      footerRight: '',
    }
    const impactDelta = overlayActive ? impactedDeltaById.get(node.componentId) : undefined
    const parent = node.parentId ? layoutNodeById.get(node.parentId) : undefined
    const position = parent
      ? { x: node.x - parent.x, y: node.y - parent.y }
      : { x: node.x, y: node.y }
    const isGroup = parentIds.has(node.componentId)
    return {
      id: node.componentId,
      type: isGroup ? 'architecture-group' : 'architecture',
      position,
      ...(node.parentId ? { parentId: node.parentId } : {}),
      style: isGroup
        ? { width: node.width, height: node.height, pointerEvents: 'none' }
        : { width: node.width, height: node.height },
      data: {
        archNode,
        selected: node.componentId === selectedComponentId,
        impacted: impactDelta !== undefined,
        impactDelta,
      },
    }
  })
}

function CanvasControls({ onResetPositions }: { onResetPositions: () => Promise<unknown> }) {
  const { isDark } = useUIEnv()
  const { zoomIn, zoomOut, fitView } = useReactFlow()
  const { zoom } = useViewport()
  const panelClass = isDark
    ? 'bg-[#080C12]/88 border-white/[0.07] text-[#E8F6FA] shadow-[0_8px_24px_rgba(0,0,0,0.45)]'
    : 'bg-white/85 border-slate-200/80 text-slate-600'
  const buttonClass = `p-1.5 rounded-lg cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`

  return (
    <div
      className={`absolute bottom-4 left-4 z-20 inline-flex items-center gap-0.5 p-1 rounded-xl backdrop-blur-xl border shadow-sm tabular-nums-strict ${panelClass}`}
    >
      <button
        type="button"
        onClick={() => zoomOut({ duration: 150 })}
        className={buttonClass}
        title="Zoom Out"
        aria-label="Zoom Out"
      >
        <Minus className="w-3.5 h-3.5" />
      </button>
      <span data-testid="canvas-zoom-percent" className="px-2 text-[10.5px] font-semibold">
        {Math.round(zoom * 100)}%
      </span>
      <button
        type="button"
        onClick={() => zoomIn({ duration: 150 })}
        className={buttonClass}
        title="Zoom In"
        aria-label="Zoom In"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
      <div className={`w-px h-4 mx-0.5 ${isDark ? 'bg-white/[0.07]' : 'bg-slate-200'}`} />
      <button
        type="button"
        onClick={() => {
          void fitView({ padding: 0.2, maxZoom: 1, duration: 200 })
        }}
        className={`px-2 py-1 rounded-lg text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
          isDark ? 'hover:bg-white/10 text-[#BBE9F4]' : 'hover:bg-slate-100 text-[#2B8B84]'
        }`}
        title="Fit Entire Graph to Viewport"
      >
        <Maximize2 className="w-3 h-3" />
        Fit View
      </button>
      <button
        type="button"
        onClick={() => {
          void onResetPositions().then(() => fitView({ padding: 0.2, maxZoom: 1, duration: 200 }))
        }}
        className={buttonClass}
        title="Reset Node Positions"
        aria-label="Reset Node Positions"
      >
        <RotateCcw className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

function ArchitectureCanvasContent({
  workspaceId,
  onOpenAdr,
  viewportScope,
  onSelectComponent,
  showInspector,
  onOpenInIde,
}: {
  workspaceId: string
  onOpenAdr?: ((adrId: string) => void) | undefined
  viewportScope: CanvasViewportScope
  onSelectComponent?: ((componentId: string) => void) | undefined
  showInspector: boolean
  onOpenInIde?: ((componentId: string) => void) | undefined
}) {
  const { isDark, motionEnabled } = useUIEnv()
  const queryClient = useQueryClient()
  const nodeDragEnabled = useNodeDragMode()
  const diagramMode = useArchitectureCanvasStore((state) => state.diagramMode)
  const setDiagramMode = useArchitectureCanvasStore((state) => state.setDiagramMode)
  const layoutInput = useMemo(
    () => ({ id: workspaceId, mode: diagramMode }),
    [diagramMode, workspaceId],
  )
  const specQuery = useQuery(orpc.ael.spec.queryOptions({ input: { id: workspaceId } }))
  const layoutQuery = useQuery({
    ...orpc.graph.layout.queryOptions({ input: layoutInput }),
    enabled: specQuery.data?.status === 'ready',
  })
  const selectedComponentId = useArchitectureCanvasStore((state) => state.selectedComponentId)
  const inspectorOpen = useArchitectureCanvasStore((state) => state.inspectorOpen)
  const selectComponent = useArchitectureCanvasStore((state) => state.selectComponent)
  const clearSelection = useArchitectureCanvasStore((state) => state.clearSelection)
  const closeInspector = useArchitectureCanvasStore((state) => state.closeInspector)
  const viewport = useArchitectureCanvasStore((state) =>
    viewportScope === 'ide' ? state.ideViewport : state.viewport,
  )
  const setViewport = useArchitectureCanvasStore((state) =>
    viewportScope === 'ide' ? state.setIdeViewport : state.setViewport,
  )
  const overlayPrNumber = usePrImpactOverlayStore((state) => state.overlayPrNumber)
  const setOverlayPrNumber = usePrImpactOverlayStore((state) => state.setOverlayPrNumber)
  const authStatusQuery = useQuery(orpc.auth.status.queryOptions())
  const overlayImpactQuery = useQuery({
    ...orpc.impact.pullRequest.queryOptions({
      input: { id: workspaceId, number: overlayPrNumber ?? 0 },
    }),
    enabled: overlayPrNumber !== null,
  })
  const linksEnabled =
    inspectorOpen && selectedComponentId !== null && authStatusQuery.data?.authenticated === true
  const linksQuery = useQuery({
    ...orpc.links.resolve.queryOptions({ input: { id: workspaceId } }),
    enabled: linksEnabled,
  })
  const focusRequest = useArchitectureCanvasStore((state) => state.focusRequest)
  const clearFocusRequest = useArchitectureCanvasStore((state) => state.clearFocusRequest)
  const reactFlow = useReactFlow()
  const adrLinksEnabled = inspectorOpen && selectedComponentId !== null
  const componentAdrsQuery = useQuery({
    ...orpc.componentLinks.componentAdrs.queryOptions({
      input: { id: workspaceId, componentId: selectedComponentId ?? '' },
    }),
    enabled: adrLinksEnabled,
  })

  const [nodes, setNodes] = useState<ArchitectureCanvasFlowNode[]>([])

  const layoutQueryKey = orpc.graph.layout.queryOptions({ input: layoutInput }).queryKey
  const setPositionMutation = useMutation({
    mutationFn: (input: { componentId: string; x: number; y: number }) =>
      rpcClient.graph.setNodePosition({
        id: workspaceId,
        mode: diagramMode,
        componentId: input.componentId,
        x: input.x,
        y: input.y,
      }),
    onSuccess: (result) => {
      queryClient.setQueryData(layoutQueryKey, result)
    },
  })
  const resetPositionsMutation = useMutation({
    mutationFn: () => rpcClient.graph.resetNodePositions({ id: workspaceId, mode: diagramMode }),
    onSuccess: (result) => {
      queryClient.setQueryData(layoutQueryKey, result)
    },
  })

  useEffect(() => {
    if (workspaceId) {
      clearSelection()
    }
  }, [clearSelection, workspaceId])

  const spec = specQuery.data
  const snapshot = spec?.status === 'ready' ? spec.snapshot : null
  const nodeDataById = useMemo(
    () => (snapshot ? buildArchNodeCardDataMap(snapshot) : new Map<string, ArchNodeCardData>()),
    [snapshot],
  )
  const selectedComponent = useMemo(
    () =>
      selectedComponentId && snapshot
        ? (snapshot.components.find((component) => component.id === selectedComponentId) ?? null)
        : null,
    [selectedComponentId, snapshot],
  )
  const selectedBinding = useMemo(
    () =>
      selectedComponent && snapshot
        ? snapshot.bindings.find((binding) => binding.componentId === selectedComponent.id)
        : undefined,
    [selectedComponent, snapshot],
  )
  const selectedInvariants = useMemo(
    () =>
      selectedComponent && snapshot
        ? snapshot.invariants.filter((invariant) => invariant.scope.includes(selectedComponent.id))
        : [],
    [selectedComponent, snapshot],
  )
  const overlayImpact = overlayPrNumber !== null ? (overlayImpactQuery.data ?? null) : null
  const impactedDeltaById = useMemo(
    () =>
      overlayImpact
        ? buildImpactedComponentMap(overlayImpact.impactedComponents)
        : new Map<string, ImpactedComponentDelta>(),
    [overlayImpact],
  )
  const impactedComponentIds = useMemo(() => new Set(impactedDeltaById.keys()), [impactedDeltaById])
  const linkedPullRequests = useMemo(() => {
    if (!selectedComponentId) {
      return []
    }
    return (linksQuery.data?.pullRequests ?? [])
      .filter((pullRequest) => pullRequest.impactedComponentIds.includes(selectedComponentId))
      .map((pullRequest) => ({ number: pullRequest.number, title: pullRequest.title }))
  }, [linksQuery.data, selectedComponentId])
  const linkedAdrs = useMemo(
    () =>
      (componentAdrsQuery.data?.adrs ?? []).map((adr) => ({
        id: adr.id,
        title: adr.title,
        status: adr.status,
      })),
    [componentAdrsQuery.data],
  )

  useEffect(() => {
    if (!layoutQuery.data) {
      setNodes([])
      return
    }
    const selected = useArchitectureCanvasStore.getState().selectedComponentId
    setNodes(
      buildFlowNodes(
        layoutQuery.data,
        nodeDataById,
        selected,
        impactedDeltaById,
        overlayImpact !== null,
      ),
    )
  }, [layoutQuery.data, nodeDataById, impactedDeltaById, overlayImpact])

  useEffect(() => {
    setNodes((current) =>
      current.map((node) => {
        const selected = node.id === selectedComponentId
        if (node.data.selected === selected) {
          return node
        }
        return {
          ...node,
          data: { ...node.data, selected },
        } as ArchitectureCanvasFlowNode
      }),
    )
  }, [selectedComponentId])

  useEffect(() => {
    if (!focusRequest) {
      return
    }
    if (!nodes.some((node) => node.id === focusRequest.componentId)) {
      return
    }
    void reactFlow.fitView({
      nodes: [{ id: focusRequest.componentId }],
      padding: 0.6,
      maxZoom: 1.2,
      duration: motionEnabled ? 250 : 0,
    })
    clearFocusRequest()
  }, [clearFocusRequest, focusRequest, motionEnabled, nodes, reactFlow])

  const handleNodesChange = useCallback<OnNodesChange<ArchitectureCanvasFlowNode>>((changes) => {
    setNodes((current) => applyNodeChanges(changes, current))
  }, [])

  const edges = useMemo<ArchitectureFlowEdge[]>(() => {
    if (!layoutQuery.data) {
      return []
    }
    const isDataFlow = diagramMode === 'dataflow'
    const baseStroke = isDataFlow ? '#2B8B84' : isDark ? '#2A425E' : '#94A3B8'
    const impactedEdgeIds = computeImpactedEdgeIds(layoutQuery.data.edges, impactedComponentIds)
    const layoutNodeById = new Map(layoutQuery.data.nodes.map((node) => [node.componentId, node]))
    const absoluteNodes = currentAbsoluteNodes(nodes)
    return layoutQuery.data.edges.map((edge) => {
      const impacted = overlayImpact !== null && impactedEdgeIds.has(edge.id)
      const stroke = impacted ? (isDark ? '#F59E0B' : '#D97706') : baseStroke
      const sourceNode = layoutNodeById.get(edge.sourceComponentId)
      const targetNode = layoutNodeById.get(edge.targetComponentId)
      const sourcePosition = absoluteNodes.get(edge.sourceComponentId)
      const targetPosition = absoluteNodes.get(edge.targetComponentId)
      const points =
        sourceNode && targetNode && sourcePosition && targetPosition
          ? liveEdgePoints(edge.points, sourceNode, targetNode, sourcePosition, targetPosition)
          : edge.points
      return {
        id: edge.id,
        type: 'architecture',
        source: edge.sourceComponentId,
        target: edge.targetComponentId,
        data: { points, variant: diagramMode, impacted },
        style: {
          stroke,
          strokeWidth: impacted ? 2.75 : isDataFlow ? 2.2 : 1.75,
          ...(impacted || isDataFlow ? { strokeDasharray: '6 5' } : {}),
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: stroke,
          width: 14,
          height: 14,
        },
      }
    })
  }, [impactedComponentIds, layoutQuery.data, diagramMode, isDark, nodes, overlayImpact])

  if (specQuery.isPending) {
    return (
      <div className="absolute inset-0 flex items-center justify-center p-6">
        <div
          className={`text-[11px] font-semibold ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}
        >
          Loading AEL Spec…
        </div>
      </div>
    )
  }

  if (spec?.status !== 'ready') {
    const status = spec?.status ?? 'cli-error'
    if (status === 'no-spec') {
      return (
        <div className="absolute inset-0 flex items-center justify-center p-6">
          <CanvasStatePanel
            eyebrow="Workspace · AEL"
            title="AEL Spec がありません"
            description="この Workspace には AEL Spec がありません。アーキテクチャ図と PR の影響判定は利用できませんが、Issue / PR と ADR の閲覧はそのまま使えます。"
            details={['.ael/ not found']}
          />
        </div>
      )
    }
    if (status === 'unsupported-version') {
      return (
        <div className="absolute inset-0 flex items-center justify-center p-6">
          <CanvasStatePanel
            tone="warning"
            eyebrow="Workspace · AEL Version"
            title="サポート外の AEL バージョン"
            description="この Workspace の Spec は同梱 CLI より新しい AEL 構文を使っています。版が固定されているため、図を部分的に描かず Workspace 単位のエラーとして表示します。"
            details={[
              `aelVersion: ${spec?.aelVersion ?? 'unknown'}`,
              `supportedVersion: ${spec?.supportedVersion ?? 'unknown'}`,
            ]}
          />
        </div>
      )
    }
    if (status === 'validation-failed') {
      return (
        <div className="absolute inset-0 flex items-center justify-center p-6">
          <CanvasStatePanel
            tone="error"
            eyebrow="Workspace · AEL Validation"
            title="AEL Spec の検証に失敗しました"
            description={spec?.errorMessage ?? 'AEL CLI の出力を検証できませんでした。'}
            details={[spec?.errorCode ?? 'AEL_VALIDATION_FAILED']}
          />
        </div>
      )
    }
    return (
      <div className="absolute inset-0 flex items-center justify-center p-6">
        <CanvasStatePanel
          tone="error"
          eyebrow="Workspace · AEL Error"
          title="AEL Spec を読み込めませんでした"
          description={spec?.errorMessage ?? 'AEL CLI の実行に失敗しました。'}
          details={[spec?.errorCode ?? 'AEL_CLI_ERROR']}
        />
      </div>
    )
  }

  if (layoutQuery.isPending) {
    return (
      <div className="absolute inset-0 flex items-center justify-center p-6">
        <div
          className={`text-[11px] font-semibold ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}
        >
          Computing {diagramMode === 'dataflow' ? 'data flow' : 'architecture'} layout…
        </div>
      </div>
    )
  }

  if (layoutQuery.isError) {
    return (
      <div className="absolute inset-0 flex items-center justify-center p-6">
        <CanvasStatePanel
          tone="error"
          eyebrow="Workspace · Layout"
          title="レイアウトを計算できませんでした"
          description="アーキテクチャ図のレイアウト計算に失敗しました。"
        />
      </div>
    )
  }

  if (diagramMode === 'dataflow' && !layoutQuery.data?.hasFlow) {
    return (
      <div
        data-testid="dataflow-empty-state-container"
        className="absolute inset-0 overflow-y-auto p-6 pb-24"
      >
        <div className="flex min-h-full items-center justify-center">
          <CanvasStatePanel
            eyebrow="Data Flow モード"
            title="Flow が定義されていません"
            description="この AEL Spec には Flow エンティティがありません。Architecture モードでは Component と uses の関係を表示できます。"
            details={['ael inspect --all --json', 'flows: []']}
            actions={
              <button
                type="button"
                onClick={() => setDiagramMode('architecture')}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-[#E8F6FA] text-[10.5px] font-semibold cursor-pointer hover:brightness-110"
              >
                Architecture モードに切り替え
              </button>
            }
          />
        </div>
      </div>
    )
  }

  if (!layoutQuery.data || layoutQuery.data.nodes.length === 0) {
    return (
      <div className="absolute inset-0 flex items-center justify-center p-6">
        <CanvasStatePanel
          eyebrow="Workspace · Architecture"
          title="Component がありません"
          description="この AEL Spec には Component が定義されていません。"
          details={['components: []']}
        />
      </div>
    )
  }

  return (
    <div className="relative h-full w-full">
      <ArchitectureNodeDragModeContext.Provider value={nodeDragEnabled}>
        <ReactFlow<ArchitectureCanvasFlowNode, ArchitectureFlowEdge>
          nodes={nodes}
          edges={edges}
          nodeTypes={NODE_TYPES}
          edgeTypes={EDGE_TYPES}
          onNodesChange={handleNodesChange}
          nodesDraggable={nodeDragEnabled}
          onNodeClick={(_event, node) => {
            if (onSelectComponent) {
              onSelectComponent(node.id)
              return
            }
            selectComponent(node.id)
          }}
          onPaneClick={() => {
            if (!onSelectComponent) {
              clearSelection()
            }
          }}
          onNodeDragStop={(_event, node) => {
            const currentNodes = reactFlow.getNodes() as ArchitectureCanvasFlowNode[]
            const position = absoluteNodePosition(node, currentNodes)
            setPositionMutation.mutate({
              componentId: node.id,
              x: Math.round(position.x),
              y: Math.round(position.y),
            })
          }}
          onMoveEnd={(_event, nextViewport) => setViewport(nextViewport)}
          {...(viewport ? { defaultViewport: viewport } : {})}
          fitView={viewport === null}
          fitViewOptions={{ padding: 0.2, maxZoom: 1 }}
          minZoom={0.25}
          maxZoom={2.2}
          nodesConnectable={false}
          elementsSelectable={false}
          proOptions={{ hideAttribution: true }}
          className={isDark ? 'archadia-flow-dark' : 'archadia-flow-light'}
          style={{ background: 'transparent' }}
        >
          <CanvasControls onResetPositions={() => resetPositionsMutation.mutateAsync()} />
        </ReactFlow>
      </ArchitectureNodeDragModeContext.Provider>
      {showInspector && inspectorOpen && selectedComponent && (
        <NodeInspector
          component={selectedComponent}
          binding={selectedBinding}
          invariants={selectedInvariants}
          activePullRequest={
            overlayPrNumber !== null && overlayImpact
              ? { number: overlayPrNumber, impact: overlayImpact }
              : null
          }
          linkedPullRequests={linkedPullRequests}
          linkedPullRequestsLoading={linksEnabled && linksQuery.isPending}
          linkedPullRequestsError={linksQuery.isError}
          onSelectPullRequest={setOverlayPrNumber}
          linkedAdrs={linkedAdrs}
          linkedAdrsLoading={adrLinksEnabled && componentAdrsQuery.isPending}
          linkedAdrsError={componentAdrsQuery.isError}
          onOpenAdr={onOpenAdr}
          onOpenInIde={onOpenInIde}
          onClose={closeInspector}
        />
      )}
    </div>
  )
}

export interface ArchitectureCanvasProps {
  workspaceId: string
  onOpenAdr?: ((adrId: string) => void) | undefined
  viewportScope?: CanvasViewportScope
  onSelectComponent?: ((componentId: string) => void) | undefined
  showInspector?: boolean
  onOpenInIde?: ((componentId: string) => void) | undefined
}

export function ArchitectureCanvas({
  workspaceId,
  onOpenAdr,
  viewportScope = 'spatial',
  onSelectComponent,
  showInspector = true,
  onOpenInIde,
}: ArchitectureCanvasProps) {
  return (
    <div className="relative flex-1 min-h-0" data-testid={`architecture-canvas-${viewportScope}`}>
      <ReactFlowProvider>
        <ArchitectureCanvasContent
          workspaceId={workspaceId}
          onOpenAdr={onOpenAdr}
          viewportScope={viewportScope}
          onSelectComponent={onSelectComponent}
          showInspector={showInspector}
          onOpenInIde={onOpenInIde}
        />
      </ReactFlowProvider>
    </div>
  )
}
