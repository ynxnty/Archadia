import { FolderGit2, Plus } from 'lucide-react'
import { useUIEnv } from '@/shared/config'

export interface HomeEmptyStateProps {
  onRegisterWorkspace?: (() => void) | undefined
}

export function HomeEmptyState({ onRegisterWorkspace }: HomeEmptyStateProps) {
  const { isDark } = useUIEnv()

  return (
    <div
      className={`rounded-2xl border flex flex-col items-center text-center p-6 sm:p-7 ${
        isDark ? 'border-white/[0.08] bg-white/[0.025]' : 'border-slate-200/90 bg-white/90'
      }`}
    >
      <span
        className={`rounded-2xl border flex items-center justify-center mb-3 p-3 ${
          isDark
            ? 'bg-white/[0.05] text-[#BBE9F4] border-white/[0.08]'
            : 'bg-slate-100 text-[#243D78] border-slate-200'
        }`}
      >
        <FolderGit2 className="w-5 h-5" />
      </span>
      <div className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400 mb-1">
        Workspace
      </div>
      <h2
        className={`font-bold tracking-[-0.02em] text-[13.5px] ${
          isDark ? 'text-[#F0F9FC]' : 'text-slate-900'
        }`}
      >
        Workspace がまだありません
      </h2>
      <p
        className={`text-[11px] leading-relaxed mt-1.5 max-w-md ${
          isDark ? 'text-[#9AB6C4]' : 'text-slate-600'
        }`}
      >
        ローカルの Git リポジトリを 1 つ登録すると、Issue / PR、ADR、アーキテクチャ図を 1
        つのコックピットで俯瞰できます。
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={onRegisterWorkspace}
          className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-[#E8F6FA] text-[10.5px] font-semibold cursor-pointer hover:brightness-110 inline-flex items-center gap-1.5"
        >
          <Plus className="w-3 h-3" />
          Register Local Clone
        </button>
      </div>
    </div>
  )
}
