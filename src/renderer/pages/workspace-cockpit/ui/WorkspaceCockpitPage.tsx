import { Link } from '@tanstack/react-router'
import { useUIEnv } from '@/shared/config'

export interface WorkspaceCockpitPageProps {
  workspaceId: string
}

export function WorkspaceCockpitPage({ workspaceId }: WorkspaceCockpitPageProps) {
  const { theme, toggleTheme } = useUIEnv()

  return (
    <section className="min-h-full flex flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-xl font-bold tracking-tight">Workspace: {workspaceId}</h1>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          className="h-8 px-3 rounded-lg border border-slate-300 dark:border-white/10 text-xs font-semibold cursor-pointer"
        >
          Theme: {theme}
        </button>
        <Link to="/" className="text-xs font-semibold underline">
          Back to home
        </Link>
      </div>
    </section>
  )
}
