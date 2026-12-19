import type { GithubPullRequest } from '@shared-contracts/domain'
import { GitCommit, GitPullRequest } from 'lucide-react'
import type { ReactNode } from 'react'
import { useUIEnv } from '@/shared/config'
import { StatusPill } from '@/shared/ui'

export interface PrListItemProps {
  pr: GithubPullRequest
  actionsSlot?: ReactNode | undefined
  onOpen?: ((pr: GithubPullRequest) => void) | undefined
}

function formatTimestamp(value: string | null): string {
  if (!value) {
    return 'unknown'
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return date.toLocaleDateString()
}

export function PrListItem({ pr, actionsSlot, onOpen }: PrListItemProps) {
  const { isDark } = useUIEnv()
  const status = pr.state === 'open' ? 'Open' : 'Closed'

  return (
    <div
      data-testid={`pr-list-item-${pr.number}`}
      className={`p-4 rounded-xl border space-y-2.5 ${
        isDark ? 'bg-[#090D14] border-white/[0.07]' : 'bg-white border-slate-200/90'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpen ? () => onOpen(pr) : undefined}
            disabled={!onOpen}
            aria-label={onOpen ? `Open PR #${pr.number}: ${pr.title}` : undefined}
            className={`w-full text-left ${onOpen ? 'cursor-pointer' : 'cursor-default'}`}
          >
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <StatusPill status={status} />
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-bold tabular-nums ${
                  isDark ? 'text-[#8FAAB8]' : 'text-slate-500'
                }`}
              >
                <GitPullRequest className="w-3 h-3" />
                PR #{pr.number}
              </span>
              {pr.headRef && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] max-w-full truncate ${
                    isDark
                      ? 'bg-[#0E141E] border-white/[0.07] text-[#D6EEF5]'
                      : 'bg-slate-100 border-slate-200 text-slate-700'
                  }`}
                >
                  <GitCommit className="w-3 h-3 text-slate-400 shrink-0" />
                  <span className="truncate">{pr.headRef}</span>
                </span>
              )}
            </div>
            <h4
              className={`text-[13px] font-bold tracking-[-0.02em] leading-snug break-words ${
                isDark ? 'text-[#F0F9FC]' : 'text-slate-900'
              }`}
            >
              {pr.title}
            </h4>
            <p
              className={`text-[10.5px] mt-1 tabular-nums ${
                isDark ? 'text-[#8FAAB8]' : 'text-slate-500'
              }`}
            >
              @{pr.authorLogin} ·{' '}
              <span className="text-emerald-500 font-semibold">+{pr.additions}</span>{' '}
              <span className="text-rose-400 font-semibold">-{pr.deletions}</span> ·{' '}
              {formatTimestamp(pr.updatedAt)}
            </p>
          </button>
        </div>
        {actionsSlot && <div className="shrink-0">{actionsSlot}</div>}
      </div>
      {pr.body.trim().length > 0 && (
        <p
          className={`text-[11px] leading-relaxed whitespace-pre-line line-clamp-3 break-words ${
            isDark ? 'text-[#C2DCE6]' : 'text-slate-600'
          }`}
        >
          {pr.body}
        </p>
      )}
    </div>
  )
}
