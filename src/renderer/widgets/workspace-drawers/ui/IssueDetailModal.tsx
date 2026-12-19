import type { GithubIssue } from '@shared-contracts/domain'
import { useMutation, useQuery } from '@tanstack/react-query'
import { CircleDot, ExternalLink, X } from 'lucide-react'
import { useEffect } from 'react'
import { orpc, rpcClient } from '@/shared/api'
import { useUIEnv } from '@/shared/config'
import { StatusPill } from '@/shared/ui'

export interface IssueDetailModalProps {
  workspaceId: string
  issue: GithubIssue | null
  onClose: () => void
}

function formatTimestamp(value: string | null): string {
  if (!value) {
    return 'unknown'
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString()
}

function IssueDetailModalContent({
  workspaceId,
  issue,
  onClose,
}: {
  workspaceId: string
  issue: GithubIssue
  onClose: () => void
}) {
  const { isDark, triggerToast } = useUIEnv()
  const detailQuery = useQuery(
    orpc.github.issueDetail.queryOptions({
      input: { id: workspaceId, number: issue.number },
    }),
  )
  const openExternalMutation = useMutation({
    mutationFn: (url: string) => rpcClient.external.openUrl({ url }),
    onError: () => triggerToast('Could not open GitHub link', { tone: 'error' }),
  })

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const detail = detailQuery.data
  const labels = detail?.labels ?? issue.labels
  const assignees = detail?.assignees ?? []

  return (
    <div
      className={`fixed inset-0 z-50 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 ${
        isDark ? 'bg-black/75' : 'bg-slate-900/45'
      }`}
    >
      <button
        type="button"
        aria-label="Close issue detail backdrop"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Issue #${issue.number} detail`}
        data-testid="issue-detail-modal"
        className={`relative w-full max-w-2xl max-h-[86vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${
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
          <div className="flex items-center gap-2 flex-wrap">
            <StatusPill status={issue.state === 'open' ? 'Open' : 'Closed'} />
            <span className="inline-flex items-center gap-1 text-[11px] font-bold tabular-nums text-slate-400">
              <CircleDot className="w-3 h-3" />
              Issue #{issue.number}
            </span>
            <span className="text-[10.5px] text-slate-400">@{issue.authorLogin}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close issue detail"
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
          className={`flex-1 overflow-y-auto px-6 py-5 space-y-4 ${
            isDark ? 'bg-[#030508]' : 'bg-slate-50/70'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-[15px] font-bold tracking-[-0.02em] break-words">
                {detail?.title ?? issue.title}
              </h2>
              <p className="text-[11px] mt-1 text-slate-400 tabular-nums">
                Updated {formatTimestamp(detail?.updatedAt ?? issue.updatedAt)}
                {assignees.length > 0 ? ` · Assignees: ${assignees.join(', ')}` : ''}
              </p>
            </div>
            <button
              type="button"
              aria-label={`Open Issue #${issue.number} on GitHub`}
              onClick={() => openExternalMutation.mutate(detail?.htmlUrl ?? issue.htmlUrl)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer shrink-0 ${
                isDark
                  ? 'bg-[#161E31] hover:bg-[#1E293B] border-white/10 text-slate-200'
                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              Open on GitHub
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </button>
          </div>

          {detailQuery.isError && (
            <div
              role="status"
              className={`rounded-xl border px-3 py-2 text-[10.5px] ${
                isDark
                  ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              Showing cached issue details because the GitHub API request failed.
            </div>
          )}

          <p
            className={`text-[12px] leading-relaxed whitespace-pre-line break-words ${
              isDark ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            {(detail?.body ?? issue.body).trim().length > 0
              ? (detail?.body ?? issue.body)
              : 'No description provided.'}
          </p>

          {labels.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {labels.map((label) => (
                <span
                  key={label}
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-medium ${
                    isDark
                      ? 'bg-[#161E31] border-white/10 text-slate-300'
                      : 'bg-slate-100 border-slate-200 text-slate-600'
                  }`}
                >
                  {label}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function IssueDetailModal({ workspaceId, issue, onClose }: IssueDetailModalProps) {
  if (issue === null) {
    return null
  }
  return (
    <IssueDetailModalContent
      key={issue.number}
      workspaceId={workspaceId}
      issue={issue}
      onClose={onClose}
    />
  )
}
