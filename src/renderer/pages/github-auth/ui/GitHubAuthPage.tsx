import { Link } from '@tanstack/react-router'
import { GithubAuthPanel } from '@/features/manage-github-auth'
import { useUIEnv } from '@/shared/config'

export function GitHubAuthPage() {
  const { isDark, motionEnabled } = useUIEnv()

  return (
    <div
      className={`min-h-screen w-screen overflow-y-auto antialiased ${
        motionEnabled ? 'transition-colors duration-300' : ''
      } ${isDark ? 'bg-[#030508] text-[#F0F9FC]' : 'bg-[#F5F9FB] text-slate-900'}`}
      style={{
        backgroundImage: isDark
          ? 'radial-gradient(circle, rgba(187,233,244,0.12) 1px, transparent 1px)'
          : 'radial-gradient(circle, rgba(36,61,120,0.13) 1px, transparent 1px)',
        backgroundSize: '22px 22px',
      }}
    >
      <div className="max-w-4xl w-full mx-auto p-4 sm:p-8 space-y-4">
        <header
          className={`rounded-2xl border px-5 sm:px-6 py-4 flex items-start justify-between gap-4 ${
            isDark ? 'bg-[#0B1018] border-white/[0.08]' : 'bg-white border-slate-200'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <h1
                className={`text-[9.5px] font-bold uppercase tracking-[0.1em] ${
                  isDark ? 'text-[#BBE9F4]' : 'text-[#2B8B84]'
                }`}
              >
                GitHub Authentication
              </h1>
              <span
                className={`px-2 py-0.5 rounded-full border text-[9.5px] font-semibold ${
                  isDark
                    ? 'bg-white/[0.04] border-white/[0.08] text-slate-300'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                github.com · 1 account
              </span>
            </div>
            <h2
              className={`text-[16px] font-bold tracking-[-0.02em] ${
                isDark ? 'text-[#F0F9FC]' : 'text-slate-900'
              }`}
            >
              認証状態と資格情報の管理
            </h2>
            <p className={`text-[11px] mt-1 ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}>
              v1 は gh CLI の認証情報の流用と Fine-grained PAT の 2 方式です（OAuth Device Flow
              はなし）。
            </p>
          </div>
          <Link
            to="/"
            className={`px-3 py-1.5 rounded-lg border text-[10.5px] font-semibold shrink-0 ${
              isDark
                ? 'bg-[#1E293B] hover:bg-[#334155] border-white/10 text-slate-200'
                : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            Back to home
          </Link>
        </header>

        <GithubAuthPanel />
      </div>
    </div>
  )
}
