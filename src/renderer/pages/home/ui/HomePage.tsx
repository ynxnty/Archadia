import { Link } from '@tanstack/react-router'
import { useUIEnv } from '@/shared/config'

export function HomePage() {
  const { theme, toggleTheme, motionEnabled, toggleMotion } = useUIEnv()

  return (
    <section className="min-h-full flex flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-2xl font-bold tracking-tight">Archadia</h1>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          className="h-8 px-3 rounded-lg border border-slate-300 dark:border-white/10 text-xs font-semibold cursor-pointer"
        >
          Theme: {theme}
        </button>
        <button
          type="button"
          onClick={toggleMotion}
          className="h-8 px-3 rounded-lg border border-slate-300 dark:border-white/10 text-xs font-semibold cursor-pointer"
        >
          Motion: {motionEnabled ? 'ON' : 'OFF'}
        </button>
      </div>
      <Link
        to="/workspaces/$workspaceId"
        params={{ workspaceId: 'demo' }}
        className="text-xs font-semibold underline"
      >
        Open workspace
      </Link>
    </section>
  )
}
