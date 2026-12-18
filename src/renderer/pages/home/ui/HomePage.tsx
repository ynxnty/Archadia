import { useQuery } from '@tanstack/react-query'
import { Sparkles } from 'lucide-react'
import { orpc } from '@/shared/api'
import { useUIEnv } from '@/shared/config'
import { AmbientMeshBackdrop } from '@/shared/ui'
import { ArchadiaAsciiLogo, EmblemAsciiArt, FloatingHomeTopBar } from '@/widgets/home-hero'
import { HomeEmptyState } from './HomeEmptyState'

export interface HomePageProps {
  onRegisterWorkspace?: (() => void) | undefined
}

export function HomePage({ onRegisterWorkspace }: HomePageProps = {}) {
  const { isDark, motionEnabled, toggleMotion } = useUIEnv()
  const versionQuery = useQuery(orpc.app.version.queryOptions())

  return (
    <div
      className={`jb-home-root h-screen w-screen overflow-hidden flex flex-col antialiased select-none relative ${
        motionEnabled ? 'transition-colors duration-300' : ''
      } ${isDark ? 'bg-[#030508] text-[#F0F9FC]' : 'bg-[#F5F9FB] text-[#0F172A]'}`}
      style={{
        backgroundImage: isDark
          ? 'radial-gradient(circle, rgba(187,233,244,0.12) 1px, transparent 1px)'
          : 'radial-gradient(circle, rgba(36,61,120,0.13) 1px, transparent 1px)',
        backgroundSize: '22px 22px',
      }}
    >
      <h1 className="sr-only">Archadia</h1>
      <AmbientMeshBackdrop />

      <div className="absolute top-4 right-5 z-30 flex items-center">
        <FloatingHomeTopBar version={versionQuery.data} />
      </div>

      <main className="relative z-10 flex-1 overflow-y-auto flex flex-col justify-between px-6 sm:px-10 pt-16 pb-6">
        <div className="max-w-2xl w-full mx-auto my-auto space-y-6">
          <EmblemAsciiArt />

          <div className="flex justify-center py-2">
            <ArchadiaAsciiLogo />
          </div>

          <HomeEmptyState onRegisterWorkspace={onRegisterWorkspace} />
        </div>

        <div
          className={`max-w-2xl w-full mx-auto pt-4 flex flex-wrap items-center justify-between gap-3 text-[10px] ${
            isDark ? 'text-[#5B7785]' : 'text-slate-400'
          }`}
        >
          <div className="flex flex-wrap items-center gap-4">
            <span>
              <kbd className="font-semibold">⌘O</kbd> Select Workspace
            </span>
            <span>
              <kbd className="font-semibold">⌘⇧L</kbd> Toggle Light / Dark
            </span>
          </div>

          <button
            type="button"
            onClick={toggleMotion}
            className="inline-flex items-center gap-1 hover:text-[#2B8B84] cursor-pointer"
          >
            <Sparkles className="w-3 h-3" />
            Motion: {motionEnabled ? 'ON' : 'Static'}
          </button>
        </div>
      </main>
    </div>
  )
}
