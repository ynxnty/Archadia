import { Handle, type Node, type NodeProps, Position } from '@xyflow/react'
import { ArchNodeCard, type ArchNodeCardData } from '@/entities/arch-node'

export type ArchitectureFlowNode = Node<
  {
    archNode: ArchNodeCardData
    selected: boolean
  },
  'architecture'
>

export function ArchitectureNode({ data }: NodeProps<ArchitectureFlowNode>) {
  return (
    <>
      <Handle
        type="target"
        position={Position.Left}
        isConnectable={false}
        style={{ opacity: 0, pointerEvents: 'none' }}
      />
      <ArchNodeCard node={data.archNode} visualState={data.selected ? 'selected' : 'default'} />
      <Handle
        type="source"
        position={Position.Right}
        isConnectable={false}
        style={{ opacity: 0, pointerEvents: 'none' }}
      />
    </>
  )
}
