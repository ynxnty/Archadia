import { Handle, type Node, type NodeProps, Position } from '@xyflow/react'
import { useUIEnv } from '@/shared/config'
import type { ArchitectureNodeData } from './ArchitectureNode'
import { useArchitectureNodeDragMode } from './architecture-node-drag-mode-context'

export type ArchitectureGroupFlowNode = Node<ArchitectureNodeData, 'architecture-group'>

export function ArchitectureGroupNode({ data }: NodeProps<ArchitectureGroupFlowNode>) {
  const { isDark, motionEnabled } = useUIEnv()
  const nodeDragEnabled = useArchitectureNodeDragMode()
  const isSelected = data.selected
  const impacted = data.impacted
  const interactiveCursorClass = nodeDragEnabled
    ? 'cursor-grab active:cursor-grabbing'
    : 'cursor-pointer'

  const frameStyle = isDark
    ? impacted
      ? 'bg-[#120E0B]/45 border-2 border-amber-400/70 shadow-[0_0_28px_rgba(245,158,11,0.12)]'
      : isSelected
        ? 'bg-[#09121B]/45 border-2 border-[#BBE9F4]/60 shadow-[0_0_24px_rgba(43,139,132,0.18)]'
        : 'bg-[#080C12]/35 border border-dashed border-white/[0.14] hover:border-[#2B8B84]/55'
    : impacted
      ? 'bg-amber-50/50 border-2 border-amber-400 shadow-[0_0_24px_rgba(245,158,11,0.12)]'
      : isSelected
        ? 'bg-[#F4FBFC]/70 border-2 border-[#2B8B84] shadow-[0_0_20px_rgba(43,139,132,0.14)]'
        : 'bg-slate-50/55 border border-dashed border-slate-300 hover:border-[#2B8B84]/50'

  return (
    <div
      data-testid={`arch-group-${data.archNode.id}`}
      data-visual-state={isSelected ? 'selected' : 'default'}
      data-impacted={impacted ? 'true' : 'false'}
      className={`relative w-full h-full rounded-2xl backdrop-blur-[2px] ${
        motionEnabled ? 'transition-colors duration-300' : ''
      } ${frameStyle}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        isConnectable={false}
        style={{ opacity: 0, pointerEvents: 'none' }}
      />
      <div
        aria-hidden="true"
        data-testid={`arch-group-border-${data.archNode.id}-top`}
        className={`pointer-events-auto absolute inset-x-0 top-0 h-2 rounded-t-2xl ${interactiveCursorClass}`}
      />
      <div
        aria-hidden="true"
        data-testid={`arch-group-border-${data.archNode.id}-right`}
        className={`pointer-events-auto absolute inset-y-0 right-0 w-2 rounded-r-2xl ${interactiveCursorClass}`}
      />
      <div
        aria-hidden="true"
        data-testid={`arch-group-border-${data.archNode.id}-bottom`}
        className={`pointer-events-auto absolute inset-x-0 bottom-0 h-2 rounded-b-2xl ${interactiveCursorClass}`}
      />
      <div
        aria-hidden="true"
        data-testid={`arch-group-border-${data.archNode.id}-left`}
        className={`pointer-events-auto absolute inset-y-0 left-0 w-2 rounded-l-2xl ${interactiveCursorClass}`}
      />
      <div
        data-testid={`arch-group-header-${data.archNode.id}`}
        className={`flex items-center gap-2 px-4 pt-2.5 pointer-events-auto ${interactiveCursorClass}`}
      >
        <span
          className={`px-2 py-0.5 rounded-full border text-[9px] font-semibold uppercase tracking-wider ${
            isDark
              ? 'bg-[#05080D]/90 border-white/[0.08] text-[#8AA4B2]'
              : 'bg-white/90 border-slate-200 text-slate-500'
          }`}
        >
          {data.archNode.type}
        </span>
        <span
          title={data.archNode.label}
          className={`text-[11.5px] font-bold tracking-[-0.01em] truncate ${
            isDark ? 'text-slate-200' : 'text-slate-800'
          }`}
        >
          {data.archNode.label}
        </span>
        <span className="text-[9.5px] text-slate-400 truncate">{data.archNode.tech}</span>
        {impacted && data.impactDelta && (
          <span className="ml-auto px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white text-[9.5px] font-semibold shadow-sm tabular-nums">
            +{data.impactDelta.additions} -{data.impactDelta.deletions}
          </span>
        )}
      </div>
      <Handle
        type="source"
        position={Position.Right}
        isConnectable={false}
        style={{ opacity: 0, pointerEvents: 'none' }}
      />
    </div>
  )
}
