import { Link } from '@tanstack/react-router'

export function GitHubAuthPage() {
  return (
    <section className="min-h-full flex flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-xl font-bold tracking-tight">GitHub Authentication</h1>
      <Link to="/" className="text-xs font-semibold underline">
        Back to home
      </Link>
    </section>
  )
}
