import { useQuery } from '@tanstack/react-query'
import { ChevronDown, ChevronUp, GripHorizontal, Maximize2, Network } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { usePrImpactOverlayStore } from '@/features/pr-impact-overlay'
import { orpc } from '@/shared/api'
import { useUIEnv } from '@/shared/config'
import { SlidingPillSwitch } from '@/shared/ui'
import { ArchitectureCanvas, useArchitectureCanvasStore } from '@/widgets/architecture-canvas'
import { IdeExplorer } from '@/widgets/ide-explorer'
import {
  type IdeEntitySelection,
  SPLIT_PRESETS,
  useSplitPaneStore,
} from '../model/split-pane-store'
import { IdeDetailViewer } from './IdeDetailViewer'

export interface SplitPaneIdeProps {
  workspaceId: string
  branch?: string | null | undefined
  onMaximizeToSpatial?: (() => void) | undefined
  onNavigateEntity?: ((entity: IdeEntitySelection) => void) | undefined
}

const DIAGRAM_MODE_OPTIONS = [
  { value: 'architecture' as const, label: 'Architecture' },
  { value: 'dataflow' as const, label: 'Data Flow' },
]

export function SplitPaneIde({
  workspaceId,
  branch = null,
  onMaximizeToSpatial,
  onNavigateEntity,
}: SplitPaneIdeProps) {
  const { isDark, motionEnabled } = useUIEnv()
  const rightPaneRef = useRef<HTMLDivElement | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const selectedEntity = useSplitPaneStore((state) => state.selectedEntity)
  const selectEntity = useSplitPaneStore((state) => state.selectEntity)
  const selectComponent = useSplitPaneStore((state) => state.selectComponent)
  const graphOpen = useSplitPaneStore((state) => state.graphOpen)
  const splitPercent = useSplitPaneStore((state) => state.splitPercent)
  const setGraphOpen = useSplitPaneStore((state) => state.setGraphOpen)
  const setSplitPercent = useSplitPaneStore((state) => state.setSplitPercent)
  const applyPreset = useSplitPaneStore((state) => state.applyPreset)
  const diagramMode = useArchitectureCanvasStore((state) => state.diagramMode)
  const setDiagramMode = useArchitectureCanvasStore((state) => state.setDiagramMode)
  const overlayPrNumber = usePrImpactOverlayStore((state) => state.overlayPrNumber)
  const setOverlayPrNumber = usePrImpactOverlayStore((state) => state.setOverlayPrNumber)
  const specQuery = useQuery(orpc.ael.spec.queryOptions({ input: { id: workspaceId } }))
  const snapshot = specQuery.data?.status === 'ready' ? specQuery.data.snapshot : null

  useEffect(() => {
    if (selectedEntity === null && snapshot && snapshot.components.length > 0) {
      const first = snapshot.components[0]
      if (first) {
        selectComponent(first.id)
      }
    }
  }, [selectComponent, selectedEntity, snapshot])

  useEffect(() => {
    if (!isDragging) {
      return
    }
    const handleMove = (event: MouseEvent) => {
      const pane = rightPaneRef.current
      if (!pane) {
        return
      }
      const rect = pane.getBoundingClientRect()
      if (rect.height <= 0) {
        return
      }
      const percent = ((event.clientY - rect.top) / rect.height) * 100
      setSplitPercent(percent)
    }
    const handleUp = () => {
      setIsDragging(false)
    }
    window.addEventListener('mousemove', handleMove)
    window.addEventListener('mouseup', handleUp)
    return () => {
      window.removeEventListener('mousemove', handleMove)
      window.removeEventListener('mouseup', handleUp)
    }
  }, [isDragging, setSplitPercent])

  const handleSelectEntity = useCallback(
    (entity: IdeEntitySelection) => {
      selectEntity(entity)
      if (entity.type === 'pr') {
        const number = Number(entity.id)
        if (Number.isInteger(number) && number > 0) {
          setOverlayPrNumber(number)
        }
      }
      onNavigateEntity?.(entity)
    },
    [onNavigateEntity, selectEntity, setOverlayPrNumber],
  )

  const activePreset = graphOpen
    ? SPLIT_PRESETS.find((preset) => Math.abs(splitPercent - preset.percent) < 5)?.label
    : '0/100'
  const borderCls = isDark ? 'border-white/[0.06]' : 'border-slate-200/80'

  return (
    <section
      aria-label="Split-Pane IDE"
      className={`relative flex-1 min-h-0 flex overflow-hidden ${
        isDark ? 'bg-[#030508] text-[#8FAAB8]' : 'bg-[#F5F9FB] text-slate-500'
      }`}
    >
      <IdeExplorer
        workspaceId={workspaceId}
        branch={branch}
        selectedEntity={selectedEntity}
        onSelectEntity={handleSelectEntity}
      />

      <div ref={rightPaneRef} className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        {graphOpen && (
          <div
            data-testid="ide-graph-pane"
            style={{ height: `${splitPercent}%` }}
            className={`relative shrink-0 flex flex-col min-h-0 overflow-hidden ${
              isDark ? 'bg-[#030508]' : 'bg-[#F5F9FB]'
            }`}
          >
            <div
              className={`relative z-20 h-10 px-3.5 border-b backdrop-blur-md flex items-center justify-between gap-2 shrink-0 ${
                isDark ? 'bg-[#06090E]/92 border-white/[0.06]' : 'bg-white/85 border-slate-200/80'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <SlidingPillSwitch
                  options={DIAGRAM_MODE_OPTIONS}
                  value={diagramMode}
                  onChange={setDiagramMode}
                  variant="brand"
                  widthClass="w-[196px]"
                  ariaLabel="IDE diagram mode"
                />
                {overlayPrNumber !== null && (
                  <span
                    data-testid="ide-pr-impact-overlay-badge"
                    className={`hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-semibold tabular-nums ${
                      isDark
                        ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                        : 'bg-amber-50 border-amber-200 text-amber-800'
                    }`}
                  >
                    PR #{overlayPrNumber} Overlay
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {onMaximizeToSpatial && (
                  <button
                    type="button"
                    onClick={onMaximizeToSpatial}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer ${
                      isDark
                        ? 'bg-[#161E31] hover:bg-[#1E293B] border-white/10 text-slate-200'
                        : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <Maximize2 className="w-3 h-3 text-indigo-500" />
                    <span className="hidden sm:inline">Maximize to Spatial</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setGraphOpen(false)}
                  title="Collapse graph pane to focus on Detail Viewer"
                  aria-label="Collapse graph pane"
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer ${
                    isDark
                      ? 'bg-[#0A0F17] hover:bg-white/10 border-white/[0.08] text-[#9AB6C4] hover:text-[#F0F9FC]'
                      : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Hide</span>
                </button>
              </div>
            </div>

            <div className="relative flex flex-1 min-h-0 overflow-hidden">
              <ArchitectureCanvas
                workspaceId={workspaceId}
                viewportScope="ide"
                showInspector={false}
                onSelectComponent={selectComponent}
              />
            </div>
          </div>
        )}

        <div
          className={`relative shrink-0 select-none border-b ${
            motionEnabled ? 'transition-colors' : ''
          } ${graphOpen ? 'h-7' : 'h-10'}`}
        >
          {graphOpen ? (
            <hr
              aria-orientation="horizontal"
              aria-label="Resize diagram and detail panes"
              data-testid="split-pane-divider"
              onMouseDown={(event) => {
                if ((event.target as HTMLElement).closest('button')) {
                  return
                }
                setIsDragging(true)
              }}
              className={`absolute inset-0 m-0 h-full w-full appearance-none border-0 border-t cursor-row-resize ${
                isDragging
                  ? isDark
                    ? 'bg-[#2B8B84]/25 border-[#BBE9F4]/30'
                    : 'bg-indigo-50 border-indigo-300'
                  : isDark
                    ? 'bg-[#080C12] border-white/[0.06] hover:bg-[#0E1520]'
                    : 'bg-slate-100/90 border-slate-200/90 hover:bg-slate-200/60'
              }`}
            />
          ) : (
            <div
              data-testid="split-pane-divider"
              className={`absolute inset-0 ${
                isDark ? 'bg-[#080C12] border-white/[0.06]' : 'bg-slate-100/90 border-slate-200/90'
              }`}
            />
          )}
          <div className="relative z-10 h-full px-3.5 flex items-center justify-between pointer-events-none">
            <div className="flex items-center gap-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400 min-w-0">
              <span className="shrink-0">Detail Viewer</span>
              <span className="text-indigo-400 truncate">
                {selectedEntity ? `:: ${selectedEntity.type}` : ':: none'}
              </span>
              {!graphOpen && (
                <button
                  type="button"
                  onClick={() => setGraphOpen(true)}
                  className={`pointer-events-auto ml-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold normal-case tracking-normal cursor-pointer shrink-0 ${
                    isDark
                      ? 'bg-[#2B8B84]/20 hover:bg-[#2B8B84]/30 border-[#BBE9F4]/25 text-[#BBE9F4]'
                      : 'bg-white hover:bg-slate-50 border-slate-200 text-[#243D78] shadow-2xs'
                  }`}
                >
                  <Network className="w-3 h-3 text-[#2B8B84]" />
                  <span>Show Graph</span>
                  <ChevronDown className="w-3 h-3" />
                </button>
              )}
            </div>

            {graphOpen ? (
              <GripHorizontal className="w-4 h-4 text-slate-400 shrink-0 hidden sm:block" />
            ) : (
              <span />
            )}

            <div className="flex items-center gap-1 tabular-nums shrink-0 pointer-events-auto">
              <button
                type="button"
                aria-pressed={activePreset === '0/100'}
                onClick={() => applyPreset('0/100')}
                title="Detail only (collapse graph)"
                className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold cursor-pointer ${
                  !graphOpen
                    ? isDark
                      ? 'bg-[#2B8B84]/30 text-[#BBE9F4]'
                      : 'bg-white text-[#243D78] shadow-2xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                0/100
              </button>
              {SPLIT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  aria-pressed={activePreset === preset.label}
                  onClick={() => applyPreset(preset.label)}
                  className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold cursor-pointer ${
                    activePreset === preset.label
                      ? isDark
                        ? 'bg-indigo-500/25 text-indigo-300'
                        : 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div
          data-testid="ide-detail-viewer"
          className={`flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden p-5 ${
            motionEnabled ? 'transition-colors' : ''
          } ${isDark ? 'bg-[#06090E]' : 'bg-white'} ${borderCls}`}
        >
          <IdeDetailViewer
            workspaceId={workspaceId}
            entity={selectedEntity}
            onSelectEntity={handleSelectEntity}
          />
        </div>
      </div>
    </section>
  )
}
