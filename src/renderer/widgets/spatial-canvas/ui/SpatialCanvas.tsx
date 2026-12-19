import { useUIEnv } from '@/shared/config'
import { AmbientMeshBackdrop } from '@/shared/ui'
import { ArchitectureCanvas } from '@/widgets/architecture-canvas'

export interface SpatialCanvasProps {
  workspaceId: string
}

export function SpatialCanvas({ workspaceId }: SpatialCanvasProps) {
  const { isDark } = useUIEnv()

  return (
    <section
      aria-label="Spatial Canvas"
      className={`relative flex-1 min-h-0 overflow-hidden flex ${
        isDark ? 'bg-[#030508] text-[#8FAAB8]' : 'bg-[#F5F9FB] text-slate-500'
      }`}
    >
      <AmbientMeshBackdrop />
      <div className="relative z-10 flex-1 min-h-0 flex">
        <ArchitectureCanvas workspaceId={workspaceId} />
      </div>
    </section>
  )
}
