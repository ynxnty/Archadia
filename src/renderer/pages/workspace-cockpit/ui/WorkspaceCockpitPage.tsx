import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { UnauthenticatedIssuePrNotice } from '@/features/manage-github-auth'
import { orpc } from '@/shared/api'
import { useUIEnv } from '@/shared/config'

export interface WorkspaceCockpitPageProps {
  workspaceId: string
}

export function WorkspaceCockpitPage({ workspaceId }: WorkspaceCockpitPageProps) {
  const { theme, toggleTheme } = useUIEnv()
  const navigate = useNavigate()
  const authStatusQuery = useQuery(orpc.auth.status.queryOptions())
  const authStatus = authStatusQuery.data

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
      {authStatus && !authStatus.authenticated && (
        <div className="w-full max-w-md mt-4">
          <UnauthenticatedIssuePrNotice
            status={authStatus}
            onOpenAuth={() => {
              void navigate({ to: '/github-auth' })
            }}
          />
        </div>
      )}
    </section>
  )
}
