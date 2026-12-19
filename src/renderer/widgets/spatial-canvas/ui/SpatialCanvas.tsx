import type { GraphLayoutMode } from '@shared-contracts/domain'
import { GitPullRequest } from 'lucide-react'
import { usePrImpactOverlayStore } from '@/features/pr-impact-overlay'
import { useUIEnv } from '@/shared/config'
import { AmbientMeshBackdrop, SlidingPillSwitch } from '@/shared/ui'
import { ArchitectureCanvas, useArchitectureCanvasStore } from '@/widgets/architecture-canvas'

export interface SpatialCanvasProps {
  workspaceId: string
  onOpenAdr?: (adrId: string) => void
  onOpenInIde?: (componentId: string) => void
}

const DIAGRAM_MODE_OPTIONS = [
  { value: 'architecture' as const, label: 'Architecture' },
  { value: 'dataflow' as const, label: 'Data Flow' },
]

export function SpatialCanvas({ workspaceId, onOpenAdr, onOpenInIde }: SpatialCanvasProps) {
  const { isDark } = useUIEnv()
  const diagramMode = useArchitectureCanvasStore((state) => state.diagramMode)
  const setDiagramMode = useArchitectureCanvasStore((state) => state.setDiagramMode)
  const overlayPrNumber = usePrImpactOverlayStore((state) => state.overlayPrNumber)
  const overlayActive = overlayPrNumber !== null

  return (
    <section
      aria-label="Spatial Canvas"
      className={`relative flex-1 min-h-0 overflow-hidden flex ${
        isDark ? 'bg-[#030508] text-[#8FAAB8]' : 'bg-[#F5F9FB] text-slate-500'
      }`}
    >
      <AmbientMeshBackdrop isPrImpactActive={overlayActive} />
      <div className="relative z-10 flex-1 min-h-0 flex">
        <ArchitectureCanvas
          workspaceId={workspaceId}
          onOpenAdr={onOpenAdr}
          onOpenInIde={onOpenInIde}
        />
      </div>
      <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
        <SlidingPillSwitch<GraphLayoutMode>
          options={DIAGRAM_MODE_OPTIONS}
          value={diagramMode}
          onChange={setDiagramMode}
          variant="brand"
          widthClass="w-[236px]"
          ariaLabel="Diagram mode"
        />
        {overlayActive && (
          <span
            data-testid="pr-impact-overlay-badge"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-semibold tabular-nums ${
              isDark
                ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            <GitPullRequest className="w-3 h-3" />
            PR #{overlayPrNumber} Overlay
          </span>
        )}
      </div>
    </section>
  )
}
