import { useUIEnv } from '@/shared/config'

export interface ImpactedComponentSummary {
  componentId: string
  label: string
  fileCount: number
  additions: number
  deletions: number
}

export interface ImpactedComponentsListProps {
  components: readonly ImpactedComponentSummary[]
  onSelectComponent?: ((componentId: string) => void) | undefined
}

export function ImpactedComponentsList({
  components,
  onSelectComponent,
}: ImpactedComponentsListProps) {
  const { isDark } = useUIEnv()

  if (components.length === 0) {
    return (
      <div
        data-testid="pr-impacted-components-empty"
        className={`rounded-xl border p-4 text-center text-[11px] text-slate-400 ${
          isDark ? 'bg-[#090D14] border-white/[0.06]' : 'bg-slate-50/90 border-slate-200/80'
        }`}
      >
        No Impacted Components.
      </div>
    )
  }

  return (
    <div
      data-testid="pr-impacted-components"
      className={`rounded-xl border divide-y overflow-hidden ${
        isDark
          ? 'bg-[#090D14] border-white/[0.06] divide-white/[0.05]'
          : 'bg-white border-slate-200/80 divide-slate-100'
      }`}
    >
      {components.map((component) => (
        <div
          key={component.componentId}
          data-testid={`pr-impacted-component-${component.componentId}`}
          className={`px-3.5 py-2.5 flex items-center justify-between gap-3 text-[11px] ${
            isDark ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50/80'
          }`}
        >
          <div className="min-w-0">
            {onSelectComponent ? (
              <button
                type="button"
                data-testid={`pr-impacted-component-open-${component.componentId}`}
                onClick={() => onSelectComponent(component.componentId)}
                className={`text-left font-semibold truncate cursor-pointer hover:underline ${
                  isDark ? 'text-slate-100' : 'text-slate-900'
                }`}
                title={component.componentId}
              >
                {component.label}
              </button>
            ) : (
              <div
                className={`font-semibold truncate ${isDark ? 'text-slate-100' : 'text-slate-900'}`}
                title={component.componentId}
              >
                {component.label}
              </div>
            )}
            <div className="text-[9.5px] text-slate-400 truncate">{component.componentId}</div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
            <span
              className={`px-1.5 py-0.5 rounded-full border text-[9.5px] font-semibold ${
                isDark
                  ? 'bg-white/5 border-white/10 text-slate-300'
                  : 'bg-slate-100 border-slate-200 text-slate-600'
              }`}
            >
              {component.fileCount} {component.fileCount === 1 ? 'file' : 'files'}
            </span>
            <span className="text-emerald-500 font-semibold">+{component.additions}</span>
            <span className="text-rose-400 font-semibold">-{component.deletions}</span>
          </div>
        </div>
      ))}
    </div>
  )
}
