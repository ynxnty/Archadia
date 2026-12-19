import type { GraphLayoutPoint } from '@shared-contracts/domain'
import { BaseEdge, type Edge, type EdgeProps } from '@xyflow/react'
import { useMemo } from 'react'
import { buildOrthogonalPath, pointsToPath } from '@/shared/lib'

export type ArchitectureFlowEdge = Edge<
  {
    points: GraphLayoutPoint[]
    variant?: 'architecture' | 'dataflow'
  },
  'architecture'
>

export function ArchitectureEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  data,
  markerEnd,
  style,
}: EdgeProps<ArchitectureFlowEdge>) {
  const path = useMemo(() => {
    const points = data?.points ?? []
    if (points.length >= 2) {
      const first = points[0]
      const last = points[points.length - 1]
      if (
        first &&
        last &&
        Math.abs(first.x - sourceX) < 1 &&
        Math.abs(first.y - sourceY) < 1 &&
        Math.abs(last.x - targetX) < 1 &&
        Math.abs(last.y - targetY) < 1
      ) {
        return pointsToPath(points)
      }
    }
    return buildOrthogonalPath({ x: sourceX, y: sourceY }, { x: targetX, y: targetY }).pathD
  }, [data?.points, sourceX, sourceY, targetX, targetY])

  return (
    <BaseEdge
      id={id}
      path={path}
      {...(markerEnd ? { markerEnd } : {})}
      {...(style ? { style } : {})}
    />
  )
}
