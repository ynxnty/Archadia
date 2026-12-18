import type { GithubAuthStatus, UpdateCheckResult } from '@shared-contracts/domain'
import {
  AlertTriangle,
  ArrowUpRight,
  ExternalLink,
  KeyRound,
  Moon,
  RefreshCw,
  Sun,
  Tag,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useUIEnv } from '@/shared/config'
import { StatusPill, type StatusPillStatus } from '@/shared/ui'

function GitHubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
    </svg>
  )
}

export interface FloatingHomeTopBarProps {
  version?: string | undefined
  updateResult?: UpdateCheckResult | undefined
  checkingForUpdates?: boolean | undefined
  authStatus?: GithubAuthStatus | undefined
  onOpenAuth?: (() => void) | undefined
  onCheckForUpdates?: (() => void) | undefined
}

function getUpdateStatusPill(updateResult: UpdateCheckResult | undefined): StatusPillStatus {
  if (updateResult?.status === 'update-available') {
    return 'Update available'
  }
  if (updateResult?.status === 'check-failed') {
    return 'Check failed'
  }
  return 'Up to date'
}

function getAuthChipMeta(authStatus: GithubAuthStatus) {
  if (authStatus.method === 'pat') {
    return {
      label: authStatus.pat.storage === 'memory' ? 'PAT · session' : 'PAT',
      tone: 'ok' as const,
    }
  }
  if (authStatus.method === 'gh-cli') {
    return { label: 'gh CLI', tone: 'ok' as const }
  }
  return { label: 'Unauthenticated', tone: 'warn' as const }
}

export function FloatingHomeTopBar({
  version,
  updateResult,
  checkingForUpdates = false,
  authStatus,
  onOpenAuth,
  onCheckForUpdates,
}: FloatingHomeTopBarProps) {
  const { isDark, motionEnabled, toggleTheme } = useUIEnv()
  const [verOpen, setVerOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const versionLabel = version ? `v${version}` : 'v—'
  const authChip = authStatus ? getAuthChipMeta(authStatus) : null
  const updateAvailable = updateResult?.status === 'update-available'
  const releaseUrl = updateAvailable ? updateResult.releaseUrl : null
  const latestVersion = updateAvailable ? updateResult.latestVersion : null

  useEffect(() => {
    if (!verOpen) {
      return
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setVerOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setVerOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [verOpen])

  return (
    <div
      ref={rootRef}
      className={`inline-flex items-center p-1 rounded-full backdrop-blur-xl ${
        motionEnabled ? 'transition-all duration-300' : ''
      } ${
        isDark
          ? 'bg-[#080C12]/82 ring-1 ring-white/[0.08] shadow-[0_8px_28px_rgba(0,0,0,0.55)]'
          : 'bg-white/78 ring-1 ring-slate-900/[0.07] shadow-[0_4px_20px_rgba(15,23,42,0.06)]'
      }`}
    >
      <button
        type="button"
        onClick={toggleTheme}
        title="Toggle Light / Dark Mode (⌘⇧L)"
        className={`h-8 px-2.5 rounded-full flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer ${
          isDark
            ? 'hover:bg-white/[0.07] text-[#E2F3F8]'
            : 'hover:bg-slate-900/[0.05] text-slate-700'
        }`}
      >
        {isDark ? (
          <Moon className="w-3.5 h-3.5 text-[#BBE9F4]" />
        ) : (
          <Sun className="w-3.5 h-3.5 text-amber-500" />
        )}
        <span>{isDark ? 'Dark' : 'Light'}</span>
      </button>

      <span className={`w-px h-4 mx-0.5 ${isDark ? 'bg-white/[0.08]' : 'bg-slate-900/[0.08]'}`} />

      <div className="relative">
        <button
          type="button"
          onClick={() => setVerOpen((value) => !value)}
          aria-expanded={verOpen}
          aria-haspopup="dialog"
          className={`h-8 px-3 rounded-full flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer tabular-nums-strict ${
            verOpen
              ? isDark
                ? 'bg-[#2B8B84]/25 text-[#BBE9F4]'
                : 'bg-[#BBE9F4]/50 text-[#243D78]'
              : isDark
                ? 'hover:bg-white/[0.07] text-[#E2F3F8]'
                : 'hover:bg-slate-900/[0.05] text-slate-700'
          }`}
        >
          <Tag className="w-3.5 h-3.5 text-[#2B8B84]" />
          <span>{versionLabel}</span>
        </button>

        {verOpen && (
          <div
            role="dialog"
            aria-label="Archadia Desktop version"
            className={`absolute right-0 mt-2.5 w-72 rounded-2xl border p-4 shadow-2xl z-50 ${
              motionEnabled ? 'animate-pop-in' : ''
            } ${
              isDark
                ? 'bg-[#080C12] border-white/[0.10] text-[#F0F9FC]'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold">Archadia Desktop</span>
              <StatusPill status={getUpdateStatusPill(updateResult)} />
            </div>
            <div
              className={`text-[10.5px] space-y-1 mb-3 tabular-nums-strict ${
                isDark ? 'text-[#8FAAB8]' : 'text-slate-500'
              }`}
            >
              <div>Version: {versionLabel} (unsigned preview)</div>
              <div>Runtime: Electron 34 · Node 22</div>
              <div>Channel: GitHub Releases</div>
              {latestVersion && <div>Latest: v{latestVersion}</div>}
            </div>
            {releaseUrl && (
              <a
                href={releaseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`w-full mb-2 py-1.5 px-3 rounded-xl border text-[10.5px] font-semibold flex items-center justify-center gap-1.5 ${
                  isDark
                    ? 'bg-[#2B8B84]/20 hover:bg-[#2B8B84]/30 border-[#BBE9F4]/25 text-[#BBE9F4]'
                    : 'bg-[#BBE9F4]/35 hover:bg-[#BBE9F4]/55 border-[#2B8B84]/35 text-[#243D78]'
                }`}
              >
                <ExternalLink className="w-3 h-3" />
                View release{latestVersion ? ` v${latestVersion}` : ''} on GitHub
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                setVerOpen(false)
                onCheckForUpdates?.()
              }}
              disabled={checkingForUpdates}
              className={`w-full py-1.5 rounded-xl border text-[10.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 disabled:cursor-default ${
                isDark
                  ? 'bg-[#0E1620] hover:bg-[#142030] border-white/[0.08] text-[#BBE9F4]'
                  : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              <RefreshCw className={`w-3 h-3 ${checkingForUpdates ? 'animate-spin' : ''}`} />
              {checkingForUpdates ? 'Checking…' : 'Check for Updates'}
            </button>
          </div>
        )}
      </div>

      {authChip && (
        <>
          <span
            className={`w-px h-4 mx-0.5 ${isDark ? 'bg-white/[0.08]' : 'bg-slate-900/[0.08]'}`}
          />

          <button
            type="button"
            onClick={onOpenAuth}
            title="GitHub Authentication settings"
            aria-label="GitHub Authentication settings"
            className={`h-8 px-3 rounded-full flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer ${
              authChip.tone === 'warn'
                ? isDark
                  ? 'hover:bg-amber-500/15 text-amber-200'
                  : 'hover:bg-amber-50 text-amber-800'
                : isDark
                  ? 'hover:bg-white/[0.07] text-emerald-300'
                  : 'hover:bg-emerald-50 text-emerald-700'
            }`}
          >
            {authChip.tone === 'warn' ? (
              <AlertTriangle className="w-3.5 h-3.5" />
            ) : (
              <KeyRound className="w-3.5 h-3.5" />
            )}
            <span>{authChip.label}</span>
          </button>
        </>
      )}

      <span className={`w-px h-4 mx-0.5 ${isDark ? 'bg-white/[0.08]' : 'bg-slate-900/[0.08]'}`} />

      <a
        href="https://github.com/ynxnty/Archadia"
        target="_blank"
        rel="noopener noreferrer"
        className={`h-8 px-3 rounded-full flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer ${
          isDark
            ? 'hover:bg-white/[0.07] text-[#E2F3F8]'
            : 'hover:bg-slate-900/[0.05] text-slate-700'
        }`}
      >
        <GitHubMark className="w-3.5 h-3.5" />
        <span>github</span>
        <ArrowUpRight className="w-3 h-3 opacity-60" />
      </a>
    </div>
  )
}
