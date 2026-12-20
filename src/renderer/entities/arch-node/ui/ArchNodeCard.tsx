import { useUIEnv } from '@/shared/config'
import type { ArchIconType } from '@/shared/ui'
import { CompIcon } from '@/shared/ui'

export interface ArchNodeCardData {
  id: string
  label: string
  type: string
  icon: ArchIconType | (string & {})
  iconGradient: string
  tech: string
  pathGlob: string
  footerLeft: string
  footerRight: string
}

export type ArchNodeVisualState = 'default' | 'selected'

export interface ArchNodeImpactDelta {
  additions: number
  deletions: number
}

export interface ArchNodeCardProps {
  node: ArchNodeCardData
  visualState?: ArchNodeVisualState
  impacted?: boolean
  impactDelta?: ArchNodeImpactDelta | undefined
  draggable?: boolean
}

export function ArchNodeCard({
  node,
  visualState = 'default',
  impacted = false,
  impactDelta,
  draggable = false,
}: ArchNodeCardProps) {
  const { isDark, motionEnabled } = useUIEnv()
  const isSelected = visualState === 'selected'

  const cardStyle = isDark
    ? impacted
      ? 'bg-[#120E0B]/95 border-2 border-amber-400/85 shadow-[0_12px_32px_rgba(245,158,11,0.2)] ring-4 ring-amber-500/12'
      : isSelected
        ? 'bg-[#09121B]/96 border border-[#BBE9F4]/65 shadow-[0_12px_34px_rgba(43,139,132,0.3)] ring-4 ring-[#2B8B84]/20'
        : 'bg-[#080C12]/94 border border-white/[0.07] shadow-[0_10px_28px_rgba(0,0,0,0.65)] hover:border-[#2B8B84]/60'
    : impacted
      ? 'bg-white/95 border-2 border-amber-400 shadow-[0_12px_28px_rgba(245,158,11,0.22)] ring-4 ring-amber-500/10'
      : isSelected
        ? 'bg-white/95 border-2 border-[#2B8B84] shadow-[0_12px_28px_rgba(43,139,132,0.2)] ring-4 ring-[#2B8B84]/15'
        : 'bg-white/95 border border-slate-200/90 shadow-[0_4px_14px_rgba(15,23,42,0.05)] hover:border-[#2B8B84]/60'

  return (
    <div
      data-testid={`arch-node-${node.id}`}
      data-visual-state={visualState}
      data-impacted={impacted ? 'true' : 'false'}
      className="relative shrink-0"
      style={{ width: 250, height: 124 }}
    >
      {impacted && motionEnabled && (
        <span
          aria-hidden="true"
          data-testid={`arch-node-impact-halo-${node.id}`}
          className="pointer-events-none absolute -inset-1 rounded-[18px] bg-gradient-to-r from-amber-400/40 via-orange-400/30 to-rose-400/40 animate-impact-halo"
        />
      )}
      <button
        type="button"
        aria-pressed={isSelected}
        data-draggable={draggable ? 'true' : 'false'}
        className={`relative w-full h-full flex flex-col justify-between text-left p-4 rounded-2xl backdrop-blur-md ${
          motionEnabled ? 'transition-colors duration-300' : ''
        } ${draggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'} ${cardStyle}`}
      >
        <div className="absolute -top-2.5 right-3 flex items-center gap-1">
          {impacted && impactDelta ? (
            <span
              data-testid={`arch-node-impact-delta-${node.id}`}
              className="px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white text-[9.5px] font-semibold shadow-sm tabular-nums"
            >
              +{impactDelta.additions} -{impactDelta.deletions}
            </span>
          ) : (
            <span
              className={`px-2 py-0.5 rounded-full border text-[9px] font-semibold uppercase tracking-wider ${
                isDark
                  ? 'bg-[#05080D] border-white/[0.07] text-[#8AA4B2]'
                  : 'bg-white border-slate-200 text-slate-500'
              }`}
            >
              {node.type}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`p-2 rounded-xl shrink-0 text-white shadow-xs bg-gradient-to-br ${
              impacted ? 'from-amber-500 to-rose-500' : node.iconGradient
            }`}
          >
            <CompIcon type={node.icon} className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div
              title={node.label}
              className={`text-[12.5px] font-bold tracking-[-0.02em] truncate ${
                isDark ? 'text-slate-100' : 'text-slate-900'
              }`}
            >
              {node.label}
            </div>
            <div className="text-[10px] text-slate-400 truncate">{node.tech}</div>
          </div>
        </div>

        <div
          title={node.pathGlob}
          className={`text-[10px] truncate ${isDark ? 'text-[#BBE9F4]/90' : 'text-[#2B8B84]'}`}
        >
          {node.pathGlob}
        </div>

        <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
          <span className="truncate">{node.footerLeft}</span>
          <span
            className={`font-semibold shrink-0 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}
          >
            {node.footerRight}
          </span>
        </div>
      </button>
    </div>
  )
}
