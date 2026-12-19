import type { GraphLayoutPoint } from '@shared-contracts/domain'
import { BaseEdge, type Edge, type EdgeProps } from '@xyflow/react'
import { useMemo } from 'react'
import { useUIEnv } from '@/shared/config'
import { buildOrthogonalPath, pointsToPath } from '@/shared/lib'

export type ArchitectureFlowEdge = Edge<
  {
    points: GraphLayoutPoint[]
    variant?: 'architecture' | 'dataflow'
    impacted?: boolean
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
  const { isDark, motionEnabled } = useUIEnv()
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

  const impacted = data?.impacted === true
  const particleColor = isDark ? '#FBBF24' : '#D97706'

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        {...(markerEnd ? { markerEnd } : {})}
        {...(style ? { style } : {})}
        {...({ 'data-impacted': impacted ? 'true' : 'false' } as Record<string, string>)}
        className={impacted && motionEnabled ? 'animate-flow-dash' : undefined}
      />
      {impacted && motionEnabled && (
        <circle
          r={4.5}
          fill={particleColor}
          style={{ pointerEvents: 'none' }}
          data-testid={`impact-particle-${id}`}
        >
          <animateMotion dur="2.6s" repeatCount="indefinite" path={path} />
        </circle>
      )}
    </>
  )
}
