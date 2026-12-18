import type { GithubAuthStatus } from '@shared-contracts/domain'
import { KeyRound } from 'lucide-react'
import { useUIEnv } from '@/shared/config'

export interface UnauthenticatedIssuePrNoticeProps {
  status: GithubAuthStatus
  onOpenAuth?: (() => void) | undefined
}

export function UnauthenticatedIssuePrNotice({
  status,
  onOpenAuth,
}: UnauthenticatedIssuePrNoticeProps) {
  const { isDark } = useUIEnv()

  return (
    <div
      role="status"
      className={`rounded-2xl border p-5 flex flex-col items-center text-center ${
        isDark ? 'border-amber-400/25 bg-amber-500/[0.06]' : 'border-amber-200/90 bg-amber-50/50'
      }`}
    >
      <span
        className={`rounded-2xl border p-3 mb-3 ${
          isDark
            ? 'bg-amber-500/15 text-amber-300 border-amber-400/30'
            : 'bg-amber-50 text-amber-800 border-amber-200'
        }`}
      >
        <KeyRound className="w-5 h-5" />
      </span>
      <div className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400 mb-1">
        Issue / PR Area · GitHub Auth
      </div>
      <h2
        className={`text-[13.5px] font-bold tracking-[-0.02em] ${
          isDark ? 'text-[#F0F9FC]' : 'text-slate-900'
        }`}
      >
        GitHub に未認証です
      </h2>
      <p
        className={`text-[11px] leading-relaxed mt-1.5 max-w-md ${
          isDark ? 'text-[#9AB6C4]' : 'text-slate-600'
        }`}
      >
        Issue / PR を同期するには GitHub 認証が必要です。gh CLI の認証情報を流用するか、Fine-grained
        PAT を登録してください。公開リポジトリは未認証でも読めますが、1 時間 60
        リクエストに制限されます。
      </p>
      <div
        className={`mt-3 w-full max-w-md rounded-xl border px-3 py-2 text-left font-mono text-[10px] leading-relaxed tabular-nums-strict break-words ${
          isDark
            ? 'bg-[#04070B] border-white/[0.07] text-[#C8E4EE]'
            : 'bg-white/90 border-slate-200/90 text-slate-700'
        }`}
      >
        <div>
          {status.ghCli.authenticated
            ? 'gh CLI: installed · logged in'
            : status.ghCli.available
              ? 'gh CLI: installed · not logged in'
              : 'gh CLI: not found'}
        </div>
        <div>PAT: not registered</div>
      </div>
      {onOpenAuth && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-[#E8F6FA] text-[10.5px] font-semibold cursor-pointer hover:brightness-110"
          >
            GitHub 認証画面を開く
          </button>
        </div>
      )}
    </div>
  )
}
