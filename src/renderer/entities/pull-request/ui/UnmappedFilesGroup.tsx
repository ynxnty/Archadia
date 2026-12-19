import type { PullRequestImpactFile } from '@shared-contracts/domain'
import { AlertTriangle } from 'lucide-react'
import { useUIEnv } from '@/shared/config'
import { ChangedFileRow } from './ChangedFileRow'

export interface UnmappedFilesGroupProps {
  files: readonly PullRequestImpactFile[]
  variant?: 'detail' | 'inspector'
}

export function UnmappedFilesGroup({ files, variant = 'detail' }: UnmappedFilesGroupProps) {
  const { isDark } = useUIEnv()
  if (files.length === 0) {
    return null
  }

  if (variant === 'inspector') {
    return (
      <div className="space-y-1.5">
        <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-amber-500 flex items-center gap-1.5">
          <AlertTriangle className="w-3 h-3" />
          Unmapped
        </div>
        <div className="space-y-1">
          {files.map((file) => (
            <div
              key={`${file.filename}:${file.previousFilename ?? ''}`}
              className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-[10px] tabular-nums ${
                isDark
                  ? 'bg-amber-500/[0.06] border-amber-500/[0.16] text-slate-200'
                  : 'bg-amber-50/70 border-amber-200/80 text-slate-800'
              }`}
            >
              <span className="truncate" title={file.filename}>
                {file.filename.split('/').pop()}
              </span>
              <span
                className={`shrink-0 font-semibold ${isDark ? 'text-amber-300' : 'text-amber-800'}`}
              >
                +{file.additions} -{file.deletions}
              </span>
            </div>
          ))}
        </div>
        <div
          className={`text-[9.5px] leading-relaxed ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}
        >
          PR の変更ファイルのうち、どの Component の owns グロブにも一致しないもの。
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-2" data-testid="pr-unmapped-group">
      <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-amber-500">
        <AlertTriangle className="w-3 h-3" />
        Unmapped ({files.length})
        <span className="normal-case tracking-normal font-normal text-slate-400">
          · どの Component の owns グロブにも一致しないファイル
        </span>
      </div>
      <div
        className={`rounded-xl border divide-y overflow-hidden ${
          isDark
            ? 'bg-amber-500/[0.03] border-amber-500/20 divide-amber-500/10'
            : 'bg-amber-50/40 border-amber-200/80 divide-amber-100'
        }`}
      >
        {files.map((file) => (
          <ChangedFileRow
            key={`${file.filename}:${file.previousFilename ?? ''}`}
            path={file.filename}
            adds={`+${file.additions}`}
            dels={`-${file.deletions}`}
            testId={`pr-unmapped-file-${file.filename}`}
            targetNodeSlot={
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-semibold ${
                  isDark
                    ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                    : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}
              >
                Unmapped
              </span>
            }
          />
        ))}
      </div>
    </div>
  )
}
