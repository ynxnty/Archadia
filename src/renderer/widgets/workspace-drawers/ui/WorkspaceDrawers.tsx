import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  CircleDot,
  FileText,
  GitPullRequest,
  RefreshCw,
  WifiOff,
  X,
} from 'lucide-react'
import { IssueCard } from '@/entities/issue'
import { PrListItem } from '@/entities/pull-request'
import { orpc, rpcClient } from '@/shared/api'
import { useUIEnv } from '@/shared/config'
import { StatusPill } from '@/shared/ui'
import { IssueDetailModal } from './IssueDetailModal'
import { PrDetailModal } from './PrDetailModal'

export type WorkspaceDrawerKind = 'prs' | 'adrs' | 'issues'

export interface WorkspaceDrawersProps {
  workspaceId: string
  active: WorkspaceDrawerKind | null
  onActiveChange: (kind: WorkspaceDrawerKind | null) => void
  onOpenAdr: (adrId: string) => void
  onOpenPullRequest?: ((number: number) => void) | undefined
  onOpenIssue?: ((number: number) => void) | undefined
  onOpenComponent?: ((componentId: string) => void) | undefined
  selectedPrNumber?: number | null | undefined
  onSelectedPrNumberChange?: ((number: number | null) => void) | undefined
  selectedIssueNumber?: number | null | undefined
  onSelectedIssueNumberChange?: ((number: number | null) => void) | undefined
  onNavigateAdr?: ((adrId: string) => void) | undefined
  onNavigateComponent?: ((componentId: string) => void) | undefined
  onNavigatePullRequest?: ((number: number) => void) | undefined
  onNavigateIssue?: ((number: number) => void) | undefined
}

function queryKeyStartsWith(queryKey: readonly unknown[], prefix: string): boolean {
  const path = queryKey[0]
  return Array.isArray(path) && path[0] === prefix
}

export function WorkspaceDrawers({
  workspaceId,
  active,
  onActiveChange,
  onOpenAdr,
  onOpenPullRequest,
  onOpenIssue,
  onOpenComponent,
  selectedPrNumber = null,
  onSelectedPrNumberChange,
  selectedIssueNumber = null,
  onSelectedIssueNumberChange,
  onNavigateAdr,
  onNavigateComponent,
  onNavigatePullRequest,
  onNavigateIssue,
}: WorkspaceDrawersProps) {
  const { isDark, triggerToast } = useUIEnv()
  const queryClient = useQueryClient()
  const setSelectedPrNumber = onSelectedPrNumberChange ?? (() => {})
  const setSelectedIssueNumber = onSelectedIssueNumberChange ?? (() => {})
  const adrListQuery = useQuery(orpc.adr.list.queryOptions({ input: { id: workspaceId } }))
  const githubQuery = useQuery(orpc.github.list.queryOptions({ input: { id: workspaceId } }))
  const adrs = adrListQuery.data?.adrs ?? []
  const pullRequests = githubQuery.data?.pullRequests ?? []
  const issues = githubQuery.data?.issues ?? []
  const offline = githubQuery.data?.offline ?? false
  const rateLimited = githubQuery.data?.rateLimited ?? false
  const selectedPr = pullRequests.find((pr) => pr.number === selectedPrNumber) ?? null
  const selectedIssue = issues.find((issue) => issue.number === selectedIssueNumber) ?? null

  const syncMutation = useMutation({
    mutationFn: () => rpcClient.github.sync({ id: workspaceId }),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({
        predicate: (query) => queryKeyStartsWith(query.queryKey, 'github'),
      })
      if (result.status === 'offline') {
        triggerToast('GitHub is unreachable — showing cached items', { tone: 'error' })
      } else if (result.status === 'rate-limited') {
        triggerToast('GitHub rate limit reached — showing cached items', { tone: 'error' })
      } else if (result.status === 'synced' || result.status === 'not-modified') {
        triggerToast('GitHub items refreshed')
      }
    },
    onError: () => {
      triggerToast('Failed to refresh GitHub items', { tone: 'error' })
    },
  })

  const drawerClass = isDark
    ? 'bg-[#080C12]/96 border-white/[0.08] shadow-[0_24px_64px_rgba(0,0,0,0.8)] text-[#F0F9FC]'
    : 'bg-white/95 border-slate-200/90 shadow-[0_24px_60px_rgba(15,23,42,0.16)] text-slate-900'
  const itemClass = isDark
    ? 'bg-[#161E31]/80 border-white/10 hover:border-[#2B8B84]/70'
    : 'bg-white border-slate-200/90 hover:border-[#2B8B84]/70'

  const refreshButton = (
    <button
      type="button"
      onClick={() => syncMutation.mutate()}
      disabled={syncMutation.isPending}
      aria-label="Refresh GitHub items"
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[10.5px] font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-default ${
        isDark
          ? 'bg-white/10 hover:bg-white/15 border-white/10 text-slate-200'
          : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
      }`}
    >
      <RefreshCw className={`w-3 h-3 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
      {syncMutation.isPending ? 'Refreshing…' : 'Refresh'}
    </button>
  )

  const githubStatusBanner = (
    <>
      {offline && (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[10.5px] leading-relaxed ${
            isDark
              ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>Offline — showing cached GitHub items.</span>
        </div>
      )}
      {rateLimited && (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[10.5px] leading-relaxed ${
            isDark
              ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>GitHub rate limit reached — showing cached items.</span>
        </div>
      )}
    </>
  )

  return (
    <>
      {active !== null && (
        <section
          aria-label={
            active === 'adrs' ? 'ADRs drawer' : active === 'prs' ? 'PRs drawer' : 'Issues drawer'
          }
          className={`absolute inset-x-4 bottom-20 z-30 max-w-2xl mx-auto rounded-2xl border backdrop-blur-xl overflow-hidden max-h-[56%] flex flex-col ${drawerClass}`}
        >
          <div
            className={`px-4 py-3 border-b flex items-center justify-between gap-3 ${
              isDark ? 'border-white/[0.06]' : 'border-slate-200/70'
            }`}
          >
            <span className="text-[11.5px] font-bold uppercase tracking-wider">
              {active === 'adrs'
                ? `ADRs (${adrs.length})${adrListQuery.data?.directory ? ` · ${adrListQuery.data.directory}/` : ''}`
                : active === 'prs'
                  ? `Pull Requests (${pullRequests.length})`
                  : `Issues (${issues.length})`}
            </span>
            <div className="flex items-center gap-1.5">
              {active !== 'adrs' && refreshButton}
              <button
                type="button"
                onClick={() => onActiveChange(null)}
                aria-label={`Close ${
                  active === 'adrs' ? 'ADRs' : active === 'prs' ? 'PRs' : 'Issues'
                } drawer`}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {active === 'adrs' && (
              <>
                {adrListQuery.isPending && (
                  <div className="p-4 text-center text-[11px] text-slate-400">Loading ADRs…</div>
                )}
                {adrListQuery.isError && (
                  <div className="p-4 text-center text-[11px] text-rose-500">
                    Failed to load ADRs.
                  </div>
                )}
                {adrListQuery.isSuccess && adrs.length === 0 && (
                  <div className="p-4 text-center text-[11px] text-slate-400">
                    {adrListQuery.data?.directory
                      ? `No ADR Markdown files found in ${adrListQuery.data.directory}/.`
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
                        role="status"
                        data-testid={`adr-list-component-warning-${adr.id}`}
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
              </>
            )}

            {active === 'prs' && (
              <>
                {githubStatusBanner}
                {githubQuery.isPending && (
                  <div className="p-4 text-center text-[11px] text-slate-400">
                    Loading pull requests…
                  </div>
                )}
                {githubQuery.isError && (
                  <div className="p-4 text-center text-[11px] text-rose-500">
                    Failed to load pull requests.
                  </div>
                )}
                {githubQuery.isSuccess && pullRequests.length === 0 && (
                  <div className="p-4 text-center text-[11px] text-slate-400">
                    No pull requests cached. Use Refresh to sync from GitHub.
                  </div>
                )}
                {pullRequests.map((pr) => (
                  <PrListItem
                    key={pr.number}
                    pr={pr}
                    onOpen={(item) =>
                      onOpenPullRequest
                        ? onOpenPullRequest(item.number)
                        : setSelectedPrNumber(item.number)
                    }
                  />
                ))}
              </>
            )}

            {active === 'issues' && (
              <>
                {githubStatusBanner}
                {githubQuery.isPending && (
                  <div className="p-4 text-center text-[11px] text-slate-400">Loading issues…</div>
                )}
                {githubQuery.isError && (
                  <div className="p-4 text-center text-[11px] text-rose-500">
                    Failed to load issues.
                  </div>
                )}
                {githubQuery.isSuccess && issues.length === 0 && (
                  <div className="p-4 text-center text-[11px] text-slate-400">
                    No issues cached. Use Refresh to sync from GitHub.
                  </div>
                )}
                {issues.map((issue) => (
                  <IssueCard
                    key={issue.number}
                    issue={issue}
                    onOpen={(item) =>
                      onOpenIssue ? onOpenIssue(item.number) : setSelectedIssueNumber(item.number)
                    }
                  />
                ))}
              </>
            )}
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
        {(
          [
            { kind: 'prs', label: 'PRs', icon: GitPullRequest, count: pullRequests.length },
            { kind: 'adrs', label: 'ADRs', icon: FileText, count: adrs.length },
            { kind: 'issues', label: 'Issues', icon: CircleDot, count: issues.length },
          ] as const
        ).map((item) => {
          const Icon = item.icon
          const isActive = active === item.kind
          return (
            <button
              key={item.kind}
              type="button"
              aria-pressed={isActive}
              onClick={() => onActiveChange(isActive ? null : item.kind)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer tabular-nums ${
                isActive
                  ? isDark
                    ? 'bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-[#E8F6FA] border border-white/[0.14]'
                    : 'bg-[#243D78] text-white'
                  : isDark
                    ? 'text-[#94B3BF] hover:bg-[#142334] hover:text-[#BBE9F4]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[9.5px] ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : isDark
                      ? 'bg-white/10 text-slate-300'
                      : 'bg-slate-100 text-slate-500'
                }`}
              >
                {item.count}
              </span>
            </button>
          )
        })}
      </div>

      <PrDetailModal
        workspaceId={workspaceId}
        pr={selectedPr}
        onOpenAdr={onNavigateAdr ?? onOpenAdr}
        onOpenIssue={onNavigateIssue ?? onOpenIssue}
        onOpenComponent={onNavigateComponent ?? onOpenComponent}
        onClose={() => setSelectedPrNumber(null)}
      />
      <IssueDetailModal
        workspaceId={workspaceId}
        issue={selectedIssue}
        onOpenAdr={onNavigateAdr ?? onOpenAdr}
        onOpenPullRequest={onNavigatePullRequest ?? onOpenPullRequest}
        onOpenComponent={onNavigateComponent ?? onOpenComponent}
        onClose={() => setSelectedIssueNumber(null)}
      />
    </>
  )
}
