import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, FileText, X } from 'lucide-react'
import { orpc } from '@/shared/api'
import { useUIEnv } from '@/shared/config'
import { StatusPill } from '@/shared/ui'

export type WorkspaceDrawerKind = 'adrs'

export interface WorkspaceDrawersProps {
  workspaceId: string
  active: WorkspaceDrawerKind | null
  onActiveChange: (kind: WorkspaceDrawerKind | null) => void
  onOpenAdr: (adrId: string) => void
}

export function WorkspaceDrawers({
  workspaceId,
  active,
  onActiveChange,
  onOpenAdr,
}: WorkspaceDrawersProps) {
  const { isDark } = useUIEnv()
  const adrListQuery = useQuery(orpc.adr.list.queryOptions({ input: { id: workspaceId } }))
  const adrs = adrListQuery.data?.adrs ?? []
  const directory = adrListQuery.data?.directory ?? null

  const drawerClass = isDark
    ? 'bg-[#080C12]/96 border-white/[0.08] shadow-[0_24px_64px_rgba(0,0,0,0.8)] text-[#F0F9FC]'
    : 'bg-white/95 border-slate-200/90 shadow-[0_24px_60px_rgba(15,23,42,0.16)] text-slate-900'
  const itemClass = isDark
    ? 'bg-[#161E31]/80 border-white/10 hover:border-[#2B8B84]/70'
    : 'bg-white border-slate-200/90 hover:border-[#2B8B84]/70'

  return (
    <>
      {active === 'adrs' && (
        <section
          aria-label="ADRs drawer"
          className={`absolute inset-x-4 bottom-20 z-30 max-w-2xl mx-auto rounded-2xl border backdrop-blur-xl overflow-hidden max-h-[56%] flex flex-col ${drawerClass}`}
        >
          <div
            className={`px-4 py-3 border-b flex items-center justify-between gap-3 ${
              isDark ? 'border-white/[0.06]' : 'border-slate-200/70'
            }`}
          >
            <span className="text-[11.5px] font-bold uppercase tracking-wider">
              ADRs ({adrs.length}){directory ? ` · ${directory}/` : ''}
            </span>
            <button
              type="button"
              onClick={() => onActiveChange(null)}
              aria-label="Close ADRs drawer"
              className="p-1 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {adrListQuery.isPending && (
              <div className="p-4 text-center text-[11px] text-slate-400">Loading ADRs…</div>
            )}
            {adrListQuery.isError && (
              <div className="p-4 text-center text-[11px] text-rose-500">Failed to load ADRs.</div>
            )}
            {adrListQuery.isSuccess && adrs.length === 0 && (
              <div className="p-4 text-center text-[11px] text-slate-400">
                {directory
                  ? `No ADR Markdown files found in ${directory}/.`
                  : 'No conventional ADR directory was detected in this workspace.'}
              </div>
            )}
            {adrs.map((adr) => (
              <button
                key={adr.id}
                type="button"
                onClick={() => onOpenAdr(adr.id)}
                aria-label={`Open ${adr.id}: ${adr.title}`}
                data-testid={`adr-drawer-item-${adr.id}`}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${itemClass}`}
              >
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <FileText className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span
                    className={`text-[11px] font-bold ${
                      isDark ? 'text-indigo-400' : 'text-indigo-600'
                    }`}
                  >
                    {adr.id}
                  </span>
                  {adr.status && <StatusPill status={adr.status} />}
                  <span
                    className={`text-[11.5px] font-semibold truncate ${
                      isDark ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    {adr.title}
                  </span>
                </div>
                <div className="text-[10.5px] text-slate-400 truncate">{adr.filePath}</div>
                {adr.componentWarnings.length > 0 && (
                  <div
                    className={`mt-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[9.5px] font-semibold ${
                      isDark
                        ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                    }`}
                  >
                    <AlertTriangle className="w-3 h-3" />
                    Unknown component id:{' '}
                    {adr.componentWarnings.map((warning) => warning.componentId).join(', ')}
                  </div>
                )}
              </button>
            ))}
          </div>
        </section>
      )}

      <div
        className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 p-1.5 rounded-2xl backdrop-blur-xl border ${
          isDark
            ? 'bg-[#080C12]/92 border-white/[0.08] shadow-[0_12px_40px_rgba(0,0,0,0.75)]'
            : 'bg-white/88 border-slate-200/90 shadow-[0_12px_36px_rgba(15,23,42,0.12)]'
        }`}
      >
        <button
          type="button"
          aria-pressed={active === 'adrs'}
          onClick={() => onActiveChange(active === 'adrs' ? null : 'adrs')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer tabular-nums ${
            active === 'adrs'
              ? isDark
                ? 'bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-[#E8F6FA] border border-white/[0.14]'
                : 'bg-[#243D78] text-white'
              : isDark
                ? 'text-[#94B3BF] hover:bg-[#142334] hover:text-[#BBE9F4]'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>ADRs</span>
          <span
            className={`px-1.5 py-0.2 rounded-full text-[9.5px] ${
              active === 'adrs'
                ? 'bg-white/20 text-white'
                : isDark
                  ? 'bg-white/10 text-slate-300'
                  : 'bg-slate-100 text-slate-500'
            }`}
          >
            {adrs.length}
          </span>
        </button>
      </div>
    </>
  )
}
