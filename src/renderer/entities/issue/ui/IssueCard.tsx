import type { GithubIssue } from '@shared-contracts/domain'
import { CircleDot } from 'lucide-react'
import type { ReactNode } from 'react'
import { useUIEnv } from '@/shared/config'
import { StatusPill } from '@/shared/ui'

export interface IssueCardProps {
  issue: GithubIssue
  actionsSlot?: ReactNode | undefined
  onOpen?: ((issue: GithubIssue) => void) | undefined
}

export function IssueCard({ issue, actionsSlot, onOpen }: IssueCardProps) {
  const { isDark } = useUIEnv()
  const status = issue.state === 'open' ? 'Open' : 'Closed'

  return (
    <div
      data-testid={`issue-card-${issue.number}`}
      className={`p-4 rounded-xl border space-y-2.5 ${
        isDark ? 'bg-[#090D14] border-white/[0.07]' : 'bg-white border-slate-200/90'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpen ? () => onOpen(issue) : undefined}
            disabled={!onOpen}
            aria-label={onOpen ? `Open Issue #${issue.number}: ${issue.title}` : undefined}
            className={`w-full text-left ${onOpen ? 'cursor-pointer' : 'cursor-default'}`}
          >
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <StatusPill status={status} />
              <span className="inline-flex items-center gap-1 text-[11px] font-bold tabular-nums text-slate-400">
                <CircleDot className="w-3 h-3" />
                Issue #{issue.number}
              </span>
              <span className="text-[10.5px] text-slate-400">@{issue.authorLogin}</span>
            </div>
            <h4
              className={`text-[13px] font-bold leading-snug break-words ${
                isDark ? 'text-[#F0F9FC]' : 'text-slate-900'
              }`}
            >
              {issue.title}
            </h4>
          </button>
        </div>
        {actionsSlot}
      </div>

      {issue.body.trim().length > 0 && (
        <p
          className={`text-[11px] leading-relaxed whitespace-pre-line break-words line-clamp-4 ${
            isDark ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          {issue.body}
        </p>
      )}

      {issue.labels.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {issue.labels.map((label) => (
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
  )
}
