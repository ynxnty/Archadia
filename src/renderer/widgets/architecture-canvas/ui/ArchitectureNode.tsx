import { Handle, type Node, type NodeProps, Position } from '@xyflow/react'
import { ArchNodeCard, type ArchNodeCardData, type ArchNodeImpactDelta } from '@/entities/arch-node'

export type ArchitectureNodeData = {
  archNode: ArchNodeCardData
  selected: boolean
  impacted: boolean
  impactDelta?: ArchNodeImpactDelta | undefined
}

export type ArchitectureFlowNode = Node<ArchitectureNodeData, 'architecture'>

export function ArchitectureNode({ data }: NodeProps<ArchitectureFlowNode>) {
  return (
    <>
      <Handle
        type="target"
        position={Position.Left}
        isConnectable={false}
        style={{ opacity: 0, pointerEvents: 'none' }}
      />
      <ArchNodeCard
        node={data.archNode}
        visualState={data.selected ? 'selected' : 'default'}
        impacted={data.impacted}
        impactDelta={data.impactDelta}
      />
      <Handle
        type="source"
        position={Position.Right}
        isConnectable={false}
        style={{ opacity: 0, pointerEvents: 'none' }}
      />
    </>
  )
}
