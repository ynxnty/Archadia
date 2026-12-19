import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, GitPullRequest, Network, X } from 'lucide-react'
import { useEffect } from 'react'
import { AdrDecisionCards, MarkdownDocument } from '@/entities/adr'
import { orpc } from '@/shared/api'
import { useUIEnv } from '@/shared/config'

export interface AdrDetailModalProps {
  workspaceId: string
  adrId: string | null
  onNavigateToComponent?: ((componentId: string) => void) | undefined
  onOpenPullRequest?: ((pullRequestNumber: number) => void) | undefined
  onClose: () => void
}

export function AdrDetailModal({
  workspaceId,
  adrId,
  onNavigateToComponent,
  onOpenPullRequest,
  onClose,
}: AdrDetailModalProps) {
  const { isDark } = useUIEnv()
  const detailQuery = useQuery({
    ...orpc.adr.detail.queryOptions({
      input: { id: workspaceId, adrId: adrId ?? '' },
    }),
    enabled: adrId !== null,
  })
  const linkedComponentsQuery = useQuery({
    ...orpc.componentLinks.adrComponents.queryOptions({
      input: { id: workspaceId, adrId: adrId ?? '' },
    }),
    enabled: adrId !== null,
  })
  const linksQuery = useQuery({
    ...orpc.links.resolve.queryOptions({ input: { id: workspaceId } }),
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
  const warnings = detail?.componentWarnings ?? []
  const warningIds = new Set(warnings.map((warning) => warning.componentId))
  const linkedComponents = new Map(
    (linkedComponentsQuery.data?.components ?? []).map((component) => [
      component.componentId,
      component,
    ]),
  )
  const adrLinks = linksQuery.data?.adrs.find((entry) => entry.adrId === adrId)
  const relatedPullRequests = (linksQuery.data?.pullRequests ?? []).filter((pullRequest) =>
    (adrLinks?.pullRequestNumbers ?? []).includes(pullRequest.number),
  )
  const alertClass = isDark
    ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
    : 'bg-amber-50 border-amber-200 text-amber-900'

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
          {detail && (
            <div className="mb-4 space-y-3">
              {warnings.length > 0 && (
                <div
                  role="status"
                  data-testid="adr-detail-component-warning"
                  className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[10.5px] leading-relaxed ${alertClass}`}
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    Unknown component id:{' '}
                    {warnings.map((warning) => warning.componentId).join(', ')}
                    {' — '}not defined in the AEL Spec.
                  </span>
                </div>
              )}
              <div
                data-testid="adr-component-links"
                className={`p-3.5 rounded-xl border space-y-2 ${
                  isDark ? 'bg-[#090D14] border-white/[0.07]' : 'bg-white border-slate-200/90'
                }`}
              >
                <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                  Component Links (frontmatter components:)
                </div>
                {detail.components.length === 0 ? (
                  <p className="text-[10.5px] text-slate-400">No linked components.</p>
                ) : (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {detail.components.map((componentId) => {
                      const linked = linkedComponents.get(componentId)
                      const unknown = warningIds.has(componentId)
                      if (!linked) {
                        return (
                          <span
                            key={componentId}
                            data-testid={`adr-detail-component-${componentId}`}
                            data-unknown={unknown ? 'true' : 'false'}
                            title={
                              unknown
                                ? 'This component id does not exist in the AEL Spec'
                                : undefined
                            }
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-medium ${
                              unknown
                                ? isDark
                                  ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                                  : 'bg-amber-50 border-amber-200 text-amber-900'
                                : isDark
                                  ? 'bg-[#161E31] border-white/10 text-slate-400'
                                  : 'bg-slate-100 border-slate-200 text-slate-500'
                            }`}
                          >
                            {unknown ? (
                              <AlertTriangle className="w-3 h-3" />
                            ) : (
                              <Network className="w-3 h-3" />
                            )}
                            {componentId}
                          </span>
                        )
                      }
                      return (
                        <button
                          key={componentId}
                          type="button"
                          data-testid={`adr-detail-component-${componentId}`}
                          data-unknown="false"
                          title={`Move to ${linked.title || componentId} on the diagram`}
                          onClick={() => onNavigateToComponent?.(componentId)}
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[10.5px] font-medium cursor-pointer transition-colors ${
                            isDark
                              ? 'bg-[#161E31] hover:bg-indigo-500/20 border-white/10 text-slate-300 hover:text-indigo-300'
                              : 'bg-slate-100 hover:bg-indigo-50 border-slate-200 text-slate-700 hover:text-indigo-700'
                          }`}
                        >
                          <Network className="w-3 h-3" />
                          <span className="font-semibold">{linked.title || componentId}</span>
                          <span className="font-mono opacity-70">{componentId}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
                {linkedComponentsQuery.isError && (
                  <div role="status" className="text-[10.5px] text-amber-500">
                    Could not resolve Component Links.
                  </div>
                )}
              </div>
              <div
                data-testid="adr-linked-prs"
                className={`p-3.5 rounded-xl border space-y-2 ${
                  isDark ? 'bg-[#090D14] border-white/[0.07]' : 'bg-white border-slate-200/90'
                }`}
              >
                <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                  Linked Pull Requests
                </div>
                {linksQuery.isPending && (
                  <p className="text-[10.5px] text-slate-400">Resolving links…</p>
                )}
                {linksQuery.isError && (
                  <div role="status" className="text-[10.5px] text-amber-500">
                    Could not resolve linked Pull Requests.
                  </div>
                )}
                {linksQuery.isSuccess && relatedPullRequests.length === 0 && (
                  <p className="text-[10.5px] text-slate-400">No linked Pull Requests.</p>
                )}
                {relatedPullRequests.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {relatedPullRequests.map((pullRequest) => (
                      <button
                        key={pullRequest.number}
                        type="button"
                        data-testid={`adr-linked-pr-${pullRequest.number}`}
                        onClick={() => onOpenPullRequest?.(pullRequest.number)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer tabular-nums ${
                          isDark
                            ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300'
                            : 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800'
                        }`}
                      >
                        <GitPullRequest className="w-3 h-3" />
                        PR #{pullRequest.number}
                        <span className="opacity-80">{pullRequest.title}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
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
