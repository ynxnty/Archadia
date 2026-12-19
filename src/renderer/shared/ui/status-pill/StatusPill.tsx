import { useUIEnv } from '@/shared/config'

export type StatusPillStatus =
  | 'Open'
  | 'Draft'
  | 'Accepted'
  | 'Proposed'
  | 'Up to date'
  | 'Update available'
  | 'Check failed'
  | 'Valid'
  | 'Violations'
  | 'No AEL spec'
  | 'Unsupported AEL'

export interface StatusPillProps {
  status: StatusPillStatus | (string & {})
}

function normalizeStatus(status: string): string {
  const lowered = status.trim().toLowerCase()
  switch (lowered) {
    case 'open':
      return 'Open'
    case 'draft':
      return 'Draft'
    case 'accepted':
      return 'Accepted'
    case 'proposed':
      return 'Proposed'
    case 'up to date':
      return 'Up to date'
    case 'update available':
      return 'Update available'
    case 'check failed':
      return 'Check failed'
    case 'valid':
      return 'Valid'
    case 'violations':
      return 'Violations'
    case 'no ael spec':
      return 'No AEL spec'
    case 'unsupported ael':
      return 'Unsupported AEL'
    default:
      if (/^\d+ violations?$/.test(lowered)) {
        return status.trim()
      }
      return status
  }
}

function resolveToneKey(label: string): string {
  if (/^\d+ violations?$/.test(label.toLowerCase())) {
    return 'Violations'
  }
  return label
}

const DARK_STYLES: Record<string, string> = {
  Open: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Draft: 'bg-slate-800 text-slate-300 border-slate-700',
  Accepted: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Proposed: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  'Up to date': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  'Update available': 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  'Check failed': 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  Valid: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Violations: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  'No AEL spec': 'bg-slate-800 text-slate-300 border-slate-700',
  'Unsupported AEL': 'bg-amber-500/15 text-amber-300 border-amber-500/30',
}

const LIGHT_STYLES: Record<string, string> = {
  Open: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Draft: 'bg-slate-100 text-slate-600 border-slate-200',
  Accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Proposed: 'bg-amber-50 text-amber-800 border-amber-200',
  'Up to date': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Update available': 'bg-sky-50 text-sky-700 border-sky-200',
  'Check failed': 'bg-rose-50 text-rose-700 border-rose-200',
  Valid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Violations: 'bg-rose-50 text-rose-700 border-rose-200',
  'No AEL spec': 'bg-slate-100 text-slate-600 border-slate-200',
  'Unsupported AEL': 'bg-amber-50 text-amber-800 border-amber-200',
}

export function StatusPill({ status }: StatusPillProps) {
  const { isDark } = useUIEnv()
  const styles = isDark ? DARK_STYLES : LIGHT_STYLES
  const label = normalizeStatus(status)
  const tone = styles[resolveToneKey(label)] ?? styles.Draft

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9.5px] font-semibold uppercase tracking-wider border ${tone}`}
    >
      {label}
    </span>
  )
}
