import { useUIEnv } from '@/shared/config'

export type StatusPillStatus =
  'Open' | 'Draft' | 'Accepted' | 'Proposed' | 'Up to date' | 'Update available' | 'Check failed'

export interface StatusPillProps {
  status: StatusPillStatus
}

const DARK_STYLES: Record<StatusPillStatus, string> = {
  Open: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Draft: 'bg-slate-800 text-slate-300 border-slate-700',
  Accepted: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Proposed: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  'Up to date': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  'Update available': 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  'Check failed': 'bg-rose-500/15 text-rose-300 border-rose-500/30',
}

const LIGHT_STYLES: Record<StatusPillStatus, string> = {
  Open: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Draft: 'bg-slate-100 text-slate-600 border-slate-200',
  Accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Proposed: 'bg-amber-50 text-amber-800 border-amber-200',
  'Up to date': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Update available': 'bg-sky-50 text-sky-700 border-sky-200',
  'Check failed': 'bg-rose-50 text-rose-700 border-rose-200',
}

export function StatusPill({ status }: StatusPillProps) {
  const { isDark } = useUIEnv()
  const styles = isDark ? DARK_STYLES : LIGHT_STYLES
  const tone = styles[status] ?? styles.Draft

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9.5px] font-semibold uppercase tracking-wider border ${tone}`}
    >
      {status}
    </span>
  )
}
