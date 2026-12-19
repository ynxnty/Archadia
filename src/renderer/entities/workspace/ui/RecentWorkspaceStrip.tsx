import type { Workspace } from '@shared-contracts/domain'
import { Clock, ShieldCheck, Trash2 } from 'lucide-react'
import { useUIEnv } from '@/shared/config'
import { formatLastOpened, getWorkspaceDisplayName } from '../lib/workspace-display'
import { AelStatusPill, type AelStatusSummary } from './AelStatusPill'

export interface RecentWorkspaceStripProps {
  workspace: Workspace
  openPullRequestCount?: number | undefined
  aelStatus?: AelStatusSummary | undefined
  onOpen?: ((workspace: Workspace) => void) | undefined
  onRemove?: ((workspace: Workspace) => void) | undefined
}

export function RecentWorkspaceStrip({
  workspace,
  openPullRequestCount,
  aelStatus,
  onOpen,
  onRemove,
}: RecentWorkspaceStripProps) {
  const { isDark } = useUIEnv()
  const displayName = getWorkspaceDisplayName(workspace)
  const lastOpened = formatLastOpened(workspace.lastOpenedAt)

  return (
    <div
      className={`w-full rounded-2xl backdrop-blur-md border flex items-center gap-2 pr-2 tabular-nums-strict transition-colors ${
        isDark
          ? 'bg-[#080C12]/78 hover:bg-[#0C141E] border-white/[0.08] hover:border-[#2B8B84]/70 text-[#8FAAB8]'
          : 'bg-white/85 hover:bg-white border-slate-200/85 hover:border-[#2B8B84] text-slate-600 shadow-2xs'
      }`}
    >
      <button
        type="button"
        onClick={() => onOpen?.(workspace)}
        className="flex-1 min-w-0 text-left px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[11px] cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0 max-w-full sm:max-w-[64%]">
          <ShieldCheck className="w-4 h-4 text-[#2B8B84] shrink-0" />
          <span className="text-[10px] uppercase tracking-wider opacity-70 shrink-0">Recent:</span>
          <span
            className={`font-semibold truncate ${isDark ? 'text-[#F0F9FC]' : 'text-slate-900'}`}
          >
            {displayName}
          </span>
          <span className="truncate hidden sm:inline opacity-75">({workspace.localPath})</span>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          {workspace.issueIntegrationEnabled && openPullRequestCount !== undefined && (
            <span data-testid={`workspace-open-pr-count-${workspace.id}`}>
              <strong className={isDark ? 'text-[#F0F9FC]' : 'text-slate-900'}>
                {openPullRequestCount}
              </strong>{' '}
              PRs
            </span>
          )}
          {!workspace.issueIntegrationEnabled && (
            <span className="text-[10px] opacity-75">Issue/PR off</span>
          )}
          {aelStatus && (
            <AelStatusPill status={aelStatus} testId={`workspace-ael-status-${workspace.id}`} />
          )}
          <span className="inline-flex items-center gap-1 text-[10.5px]">
            <Clock className="w-3 h-3 text-[#2B8B84]" />
            {lastOpened}
          </span>
        </div>
      </button>
      {onRemove && (
        <button
          type="button"
          onClick={() => onRemove(workspace)}
          aria-label={`Unregister ${displayName}`}
          title="Unregister Workspace"
          className={`p-1.5 rounded-lg shrink-0 cursor-pointer ${
            isDark
              ? 'text-[#8FAAB8] hover:bg-rose-500/15 hover:text-rose-300'
              : 'text-slate-400 hover:bg-rose-50 hover:text-rose-600'
          }`}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  )
}
