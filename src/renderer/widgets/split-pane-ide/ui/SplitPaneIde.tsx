import { useUIEnv } from '@/shared/config'

export function SplitPaneIde() {
  const { isDark } = useUIEnv()

  return (
    <section
      aria-label="Split-Pane IDE"
      className={`relative flex-1 min-h-0 flex items-center justify-center ${
        isDark ? 'bg-[#030508] text-[#8FAAB8]' : 'bg-[#F5F9FB] text-slate-500'
      }`}
    >
      <p className="text-xs font-semibold">Split-Pane IDE</p>
    </section>
  )
}
