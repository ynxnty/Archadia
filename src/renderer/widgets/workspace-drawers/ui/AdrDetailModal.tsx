import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { useEffect } from 'react'
import { AdrDecisionCards, MarkdownDocument } from '@/entities/adr'
import { orpc } from '@/shared/api'
import { useUIEnv } from '@/shared/config'

export interface AdrDetailModalProps {
  workspaceId: string
  adrId: string | null
  onClose: () => void
}

export function AdrDetailModal({ workspaceId, adrId, onClose }: AdrDetailModalProps) {
  const { isDark } = useUIEnv()
  const detailQuery = useQuery({
    ...orpc.adr.detail.queryOptions({
      input: { id: workspaceId, adrId: adrId ?? '' },
    }),
    enabled: adrId !== null,
  })

  useEffect(() => {
    if (adrId === null) {
      return
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [adrId, onClose])

  if (adrId === null) {
    return null
  }

  const detail = detailQuery.data

  return (
    <div
      className={`fixed inset-0 z-50 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 ${
        isDark ? 'bg-black/75' : 'bg-slate-900/45'
      }`}
    >
      <button
        type="button"
        aria-label="Close ADR detail backdrop"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${adrId} detail`}
        data-testid="adr-detail-modal"
        className={`relative w-full max-w-3xl max-h-[86vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${
          isDark
            ? 'bg-[#080C12] border-white/[0.10] text-[#F0F9FC]'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div
          className={`px-6 py-4 border-b flex items-start justify-between gap-4 shrink-0 ${
            isDark ? 'bg-[#0B1018] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="min-w-0">
            <div
              className={`text-[10px] font-bold uppercase tracking-[0.08em] ${
                isDark ? 'text-indigo-400' : 'text-indigo-600'
              }`}
            >
              {adrId}
            </div>
            <div className="text-[12px] text-slate-400 truncate">
              {detail?.filePath ?? 'Loading ADR…'}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ADR detail"
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
              isDark
                ? 'bg-[#1E293B] hover:bg-[#334155] border-white/10 text-slate-300'
                : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          className={`flex-1 overflow-y-auto px-6 py-5 ${
            isDark ? 'bg-[#030508]' : 'bg-slate-50/70'
          }`}
        >
          {detailQuery.isPending && (
            <div className="py-10 text-center text-[11px] text-slate-400">Loading ADR…</div>
          )}
          {detailQuery.isError && (
            <div role="status" className="py-10 text-center text-[11px] text-rose-500">
              Failed to load ADR.
            </div>
          )}
          {detail &&
            (detail.parsed ? (
              <AdrDecisionCards adr={detail} />
            ) : (
              <MarkdownDocument content={detail.content} diagrams={detail.diagrams} />
            ))}
        </div>
      </div>
    </div>
  )
}
