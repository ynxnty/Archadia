import type { GithubAuthStatus } from '@shared-contracts/domain'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Terminal,
  Trash2,
} from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { orpc, rpcClient } from '@/shared/api'
import { useUIEnv } from '@/shared/config'

const FINE_GRAINED_PAT_URL = 'https://github.com/settings/personal-access-tokens/new'

const REQUIRED_PERMISSIONS = [
  'Metadata: Read-only',
  'Contents: Read-only',
  'Issues: Read-only',
  'Pull requests: Read-only',
]

function getMethodMeta(status: GithubAuthStatus, isDark: boolean) {
  if (status.method === 'pat') {
    const sessionOnly = status.pat.storage === 'memory'
    return {
      label: 'Authenticated via PAT',
      description: sessionOnly
        ? 'PAT is active for this session only (memory, not persisted).'
        : 'PAT is active and takes precedence over gh CLI.',
      icon: KeyRound,
      tone: isDark
        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
        : 'bg-emerald-50 border-emerald-200 text-emerald-800',
    }
  }

  if (status.method === 'gh-cli') {
    return {
      label: 'Authenticated via gh CLI',
      description:
        'gh CLI credentials are reused on demand and never copied or stored by Archadia.',
      icon: Terminal,
      tone: isDark
        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
        : 'bg-emerald-50 border-emerald-200 text-emerald-800',
    }
  }

  return {
    label: 'Unauthenticated',
    description:
      'No PAT registered and no usable gh CLI session. Issue / PR areas show auth guidance.',
    icon: AlertTriangle,
    tone: isDark
      ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
      : 'bg-amber-50 border-amber-200 text-amber-900',
  }
}

function getGhCliMeta(status: GithubAuthStatus, isDark: boolean) {
  if (!status.ghCli.available) {
    return {
      label: 'Not found',
      pillClass: isDark
        ? 'bg-rose-500/15 border-rose-400/30 text-rose-300'
        : 'bg-rose-50 border-rose-200 text-rose-700',
    }
  }
  if (!status.ghCli.authenticated) {
    return {
      label: 'Not logged in',
      pillClass: isDark
        ? 'bg-amber-500/15 border-amber-400/30 text-amber-300'
        : 'bg-amber-50 border-amber-200 text-amber-800',
    }
  }
  return {
    label: 'Detected & logged in',
    pillClass: isDark
      ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
      : 'bg-emerald-50 border-emerald-200 text-emerald-700',
  }
}

export function GithubAuthPanel() {
  const { isDark, motionEnabled, triggerToast } = useUIEnv()
  const queryClient = useQueryClient()
  const statusQuery = useQuery(orpc.auth.status.queryOptions())
  const statusQueryKey = orpc.auth.status.queryOptions().queryKey
  const [patInput, setPatInput] = useState('')
  const [showPat, setShowPat] = useState(false)

  const setPatMutation = useMutation({
    mutationFn: (token: string) => rpcClient.auth.setPat({ token }),
    onSuccess: (nextStatus) => {
      queryClient.setQueryData(statusQueryKey, nextStatus)
      setPatInput('')
      setShowPat(false)
      triggerToast(
        nextStatus.keyringAvailable
          ? 'PAT encrypted and saved via safeStorage'
          : 'PAT saved to memory for this session only',
      )
    },
    onError: () => {
      triggerToast('Failed to save PAT', { tone: 'error' })
    },
  })

  const removePatMutation = useMutation({
    mutationFn: () => rpcClient.auth.removePat({}),
    onSuccess: (nextStatus) => {
      queryClient.setQueryData(statusQueryKey, nextStatus)
      triggerToast(
        nextStatus.method === 'gh-cli'
          ? 'PAT deleted · falling back to gh CLI'
          : 'PAT deleted · now unauthenticated',
      )
    },
    onError: () => {
      triggerToast('Failed to delete PAT', { tone: 'error' })
    },
  })

  const status = statusQuery.data

  const textMain = isDark ? 'text-[#F0F9FC]' : 'text-slate-900'
  const textSub = isDark ? 'text-[#8FAAB8]' : 'text-slate-500'
  const cardClass = isDark ? 'bg-[#090D14] border-white/[0.07]' : 'bg-white border-slate-200/90'
  const subCardClass = isDark
    ? 'bg-[#0B1018] border-white/[0.06]'
    : 'bg-slate-50/80 border-slate-200/80'
  const inputClass = isDark
    ? 'bg-[#030508] border-white/[0.08] text-[#F0F9FC] placeholder:text-[#5B7785] focus:border-[#2B8B84]'
    : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-[#2B8B84]'

  if (!status) {
    return (
      <div className={`rounded-2xl border p-6 text-[11px] ${cardClass} ${textSub}`}>
        <div role="status">
          {statusQuery.isError ? 'Failed to load GitHub authentication status.' : 'Loading…'}
        </div>
      </div>
    )
  }

  const methodMeta = getMethodMeta(status, isDark)
  const MethodIcon = methodMeta.icon
  const ghCliMeta = getGhCliMeta(status, isDark)
  const sessionOnly = status.pat.storage === 'memory'
  const busy = setPatMutation.isPending || removePatMutation.isPending

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const token = patInput.trim()
    if (!token || busy) {
      return
    }
    setPatMutation.mutate(token)
  }

  return (
    <div className={`space-y-4 ${motionEnabled ? 'animate-pop-in' : ''}`}>
      {!status.keyringAvailable && (
        <div
          role="status"
          className={`rounded-xl border px-3.5 py-2.5 flex items-start gap-2.5 text-[11px] leading-relaxed ${
            isDark
              ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <div className="font-bold">
              OS キーリングが利用できません（safeStorage.isEncryptionAvailable() === false）
            </div>
            <div className="mt-0.5 opacity-90">
              Linux で Secret Service / KWallet がロックまたは不在のため、PAT
              はこのセッションの間だけメモリに保持されます。
              終了時に消去され、次回起動時は再登録が必要です。gh CLI
              の認証情報の流用はこの影響を受けません。
            </div>
          </div>
        </div>
      )}

      <div className={`rounded-2xl border p-4 ${cardClass}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span className={`p-2.5 rounded-xl border shrink-0 ${methodMeta.tone}`}>
              <MethodIcon className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className={`text-[13px] font-bold ${textMain}`}>{methodMeta.label}</h2>
                <span
                  className={`px-2 py-0.5 rounded-full border text-[9.5px] font-semibold ${
                    status.authenticated
                      ? isDark
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : isDark
                        ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                        : 'bg-amber-50 border-amber-200 text-amber-800'
                  }`}
                >
                  Priority: PAT -&gt; gh CLI -&gt; unauthenticated
                </span>
              </div>
              <p className={`text-[11px] mt-1 leading-relaxed ${textSub}`}>
                {methodMeta.description}
              </p>
              {status.pat.configured && (
                <div
                  className={`mt-2 inline-flex flex-wrap items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[10.5px] ${subCardClass} ${
                    isDark ? 'text-slate-200' : 'text-slate-700'
                  }`}
                >
                  <Lock className="w-3 h-3 text-[#2B8B84]" />
                  <span>PAT registered</span>
                  <span className={`font-sans text-[9.5px] ${textSub}`}>
                    {sessionOnly
                      ? 'session memory only · not persisted'
                      : 'encrypted via safeStorage'}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className={`rounded-2xl border p-4 space-y-3 ${cardClass}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`p-2 rounded-xl border ${
                  isDark
                    ? 'bg-white/[0.04] border-white/[0.08] text-[#BBE9F4]'
                    : 'bg-slate-100 border-slate-200 text-[#243D78]'
                }`}
              >
                <Terminal className="w-4 h-4" />
              </span>
              <div>
                <h3 className={`text-[12px] font-bold ${textMain}`}>gh CLI detection</h3>
                <p className={`text-[10px] ${textSub}`}>gh auth token --hostname github.com</p>
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full border text-[9.5px] font-semibold shrink-0 ${ghCliMeta.pillClass}`}
            >
              {ghCliMeta.label}
            </span>
          </div>

          <div className={`rounded-xl border p-3 space-y-1.5 text-[10.5px] ${subCardClass}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Executable</span>
              <span className={`font-mono ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                {status.ghCli.available ? 'gh detected' : 'not found'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Hostname</span>
              <span className={`font-mono ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                github.com
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Account</span>
              <span className={`font-mono ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                {status.ghCli.authenticated ? 'authenticated' : '— not logged in'}
              </span>
            </div>
          </div>

          {!status.ghCli.available && (
            <div
              className={`rounded-xl border p-3 text-[10.5px] leading-relaxed ${
                isDark
                  ? 'bg-rose-500/[0.06] border-rose-400/20 text-rose-200'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              `gh` が見つかりませんでした。PATH と代表的なインストール先（例:
              /opt/homebrew/bin、/usr/bin）を検索しました。gh をインストールするか、PAT
              を登録してください。
            </div>
          )}

          {status.ghCli.available && !status.ghCli.authenticated && (
            <div
              className={`rounded-xl border p-3 text-[10.5px] leading-relaxed ${
                isDark
                  ? 'bg-amber-500/[0.06] border-amber-400/20 text-amber-200'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              `gh` は検出されましたが github.com にログインしていません。ターミナルで{' '}
              <code>gh auth login</code> を実行するか、PAT を登録してください。
            </div>
          )}

          <p className={`text-[10px] leading-relaxed ${textSub}`}>
            {status.method === 'gh-cli'
              ? '現在 gh CLI のトークンを使用中です。トークンは保存せず、必要なときだけ取得します。'
              : status.ghCli.authenticated
                ? 'PAT が優先されるため、gh CLI は待機状態です。トークンは保存されません。'
                : 'gh CLI が使えない場合は PAT を登録できます。'}{' '}
            gh 側でログアウトやトークン更新をすれば、そのまま Archadia に反映されます。
          </p>
        </div>

        <div className={`rounded-2xl border p-4 space-y-3 ${cardClass}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`p-2 rounded-xl border ${
                  isDark
                    ? 'bg-white/[0.04] border-white/[0.08] text-[#BBE9F4]'
                    : 'bg-slate-100 border-slate-200 text-[#243D78]'
                }`}
              >
                <KeyRound className="w-4 h-4" />
              </span>
              <div>
                <h3 className={`text-[12px] font-bold ${textMain}`}>Personal Access Token</h3>
                <p className={`text-[10px] ${textSub}`}>Fine-grained PAT recommended</p>
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full border text-[9.5px] font-semibold shrink-0 ${
                status.pat.configured
                  ? sessionOnly
                    ? isDark
                      ? 'bg-amber-500/15 border-amber-400/30 text-amber-300'
                      : 'bg-amber-50 border-amber-200 text-amber-800'
                    : isDark
                      ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : isDark
                    ? 'bg-white/[0.04] border-white/[0.08] text-slate-400'
                    : 'bg-slate-100 border-slate-200 text-slate-500'
              }`}
            >
              {status.pat.configured
                ? sessionOnly
                  ? 'Registered · session only'
                  : 'Registered · encrypted'
                : 'Not registered'}
            </span>
          </div>

          <div className={`rounded-xl border p-3 ${subCardClass}`}>
            <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-1.5">
              Required fine-grained permissions
            </div>
            <ul
              className={`grid grid-cols-1 sm:grid-cols-2 gap-1 text-[10px] ${
                isDark ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              {REQUIRED_PERMISSIONS.map((scope) => (
                <li key={scope} className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                  <span>{scope}</span>
                </li>
              ))}
            </ul>
          </div>

          {status.pat.configured ? (
            <div className="space-y-2">
              <div
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[10.5px] ${subCardClass}`}
              >
                <span
                  className={`font-mono truncate ${isDark ? 'text-slate-200' : 'text-slate-700'}`}
                >
                  PAT registered
                </span>
                <span className={`inline-flex items-center gap-1 text-[9.5px] shrink-0 ${textSub}`}>
                  {sessionOnly ? (
                    <>
                      <AlertTriangle className="w-3 h-3 text-amber-500" />
                      Memory only
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3 h-3 text-emerald-500" />
                      safeStorage
                    </>
                  )}
                </span>
              </div>
              <p className={`text-[10px] leading-relaxed ${textSub}`}>
                {sessionOnly
                  ? 'キーリングが使えないため、平文トークンはセッションの間だけメモリに保持されます（SQLite・ログには保存しません）。'
                  : '暗号文だけをローカルに保存し、平文トークンは SQLite・ログ・Renderer に渡しません。'}
              </p>
              <button
                type="button"
                onClick={() => removePatMutation.mutate()}
                disabled={busy}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[10.5px] font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-default ${
                  isDark
                    ? 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-400/30 text-rose-300'
                    : 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-700'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                {removePatMutation.isPending ? 'Deleting…' : 'Delete PAT'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-2">
              <label
                htmlFor="github-pat-input"
                className={`block text-[10px] font-semibold ${textSub}`}
              >
                Register PAT
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1 min-w-0">
                  <input
                    id="github-pat-input"
                    name="token"
                    type={showPat ? 'text' : 'password'}
                    value={patInput}
                    onChange={(event) => setPatInput(event.target.value)}
                    placeholder="github_pat_..."
                    autoComplete="off"
                    spellCheck={false}
                    className={`w-full h-9 pl-3 pr-9 rounded-xl border font-mono text-[11px] focus:outline-none ${inputClass}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPat((value) => !value)}
                    title={showPat ? 'Hide input' : 'Show input'}
                    aria-label={showPat ? 'Hide PAT input' : 'Show PAT input'}
                    className={`absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded cursor-pointer ${
                      isDark
                        ? 'text-slate-400 hover:text-slate-200'
                        : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    {showPat ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={!patInput.trim() || busy}
                  className="h-9 px-3 rounded-xl bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-[#E8F6FA] text-[10.5px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                >
                  {setPatMutation.isPending ? 'Saving…' : 'Save PAT'}
                </button>
              </div>
              <p className={`text-[10px] leading-relaxed ${textSub}`}>
                推奨は fine-grained PAT です。登録時に一度だけ Main
                プロセスへ送信し、保存後は平文をアプリ内に保持しません。
              </p>
            </form>
          )}

          <a
            href={FINE_GRAINED_PAT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
              isDark ? 'text-[#BBE9F4] hover:text-white' : 'text-[#243D78] hover:text-[#2B8B84]'
            }`}
          >
            Create fine-grained PAT on GitHub
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      <div
        className={`rounded-2xl border px-4 py-3 text-[10px] leading-relaxed ${
          isDark
            ? 'bg-white/[0.02] border-white/[0.06] text-[#8FAAB8]'
            : 'bg-white border-slate-200 text-slate-500'
        }`}
      >
        <div className="font-semibold mb-1">Notes</div>
        <div>
          ・ Archadia は読み取り専用の API しか呼びません（ADR-0002）。PAT は fine-grained の
          Read-only 権限を推奨します。
        </div>
        <div>
          ・ v1 は github.com の 1 アカウントのみ対応します。GitHub Enterprise Server
          と複数アカウントの切り替えは範囲外です。
        </div>
      </div>
    </div>
  )
}
