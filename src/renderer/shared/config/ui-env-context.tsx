import {
  type AppearanceSettings,
  DEFAULT_APPEARANCE_SETTINGS,
  type Theme,
} from '@shared-contracts/domain'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'

export type { AppearanceSettings, Theme }

export interface AppearanceStorage {
  load: () => Promise<AppearanceSettings> | AppearanceSettings
  save: (settings: AppearanceSettings) => Promise<unknown> | unknown
}

export type ToastTone = 'info' | 'error'

export interface ToastOptions {
  tone?: ToastTone
}

export interface UIEnv {
  theme: Theme
  isDark: boolean
  toggleTheme: () => void
  setTheme: (theme: Theme) => void
  motionEnabled: boolean
  toggleMotion: () => void
  setMotionEnabled: (enabled: boolean) => void
  prefersReducedMotion: boolean
  triggerToast: (message: string, options?: ToastOptions) => void
}

export const UIEnvContext = createContext<UIEnv | null>(null)

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

function getReducedMotionMediaQuery(): MediaQueryList | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return null
  }
  return window.matchMedia(REDUCED_MOTION_QUERY)
}

function getReducedMotionSnapshot(): boolean {
  return getReducedMotionMediaQuery()?.matches ?? false
}

function subscribeReducedMotion(onChange: () => void): () => void {
  const mediaQuery = getReducedMotionMediaQuery()
  if (!mediaQuery) {
    return () => {}
  }

  mediaQuery.addEventListener('change', onChange)
  return () => {
    mediaQuery.removeEventListener('change', onChange)
  }
}

function serializeSettings(settings: AppearanceSettings): string {
  return JSON.stringify(settings)
}

export interface UIEnvProviderProps {
  children: ReactNode
  storage?: AppearanceStorage | undefined
  initialSettings?: AppearanceSettings | undefined
}

export function UIEnvProvider({
  children,
  storage,
  initialSettings = DEFAULT_APPEARANCE_SETTINGS,
}: UIEnvProviderProps) {
  const [settings, setSettings] = useState<AppearanceSettings>(() => ({ ...initialSettings }))
  const [hydrated, setHydrated] = useState(storage === undefined)
  const lastSavedRef = useRef<string | null>(null)
  const userChangedRef = useRef(false)
  const [toast, setToast] = useState<{ message: string; tone: ToastTone } | null>(null)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false,
  )

  useEffect(() => {
    if (!storage) {
      return
    }

    let cancelled = false
    Promise.resolve(storage.load())
      .then((loaded) => {
        if (cancelled) {
          return
        }
        if (!userChangedRef.current) {
          setSettings(loaded)
          lastSavedRef.current = serializeSettings(loaded)
        }
        setHydrated(true)
      })
      .catch(() => {
        if (!cancelled) {
          setHydrated(true)
        }
      })

    return () => {
      cancelled = true
    }
  }, [storage])

  useEffect(() => {
    if (!storage || !hydrated) {
      return
    }

    const serialized = serializeSettings(settings)
    if (lastSavedRef.current === serialized) {
      return
    }

    lastSavedRef.current = serialized
    Promise.resolve(storage.save(settings)).catch(() => {
      if (lastSavedRef.current === serialized) {
        lastSavedRef.current = null
      }
    })
  }, [hydrated, settings, storage])

  const setTheme = useCallback((theme: Theme) => {
    userChangedRef.current = true
    setSettings((previous) => (previous.theme === theme ? previous : { ...previous, theme }))
  }, [])

  const toggleTheme = useCallback(() => {
    userChangedRef.current = true
    setSettings((previous) => ({
      ...previous,
      theme: previous.theme === 'light' ? 'dark' : 'light',
    }))
  }, [])

  const setMotionEnabled = useCallback((enabled: boolean) => {
    userChangedRef.current = true
    setSettings((previous) =>
      previous.motionEnabled === enabled ? previous : { ...previous, motionEnabled: enabled },
    )
  }, [])

  const toggleMotion = useCallback(() => {
    userChangedRef.current = true
    setSettings((previous) => ({ ...previous, motionEnabled: !previous.motionEnabled }))
  }, [])

  const triggerToast = useCallback((message: string, options?: ToastOptions) => {
    setToast({ message, tone: options?.tone ?? 'info' })
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
    }
    toastTimerRef.current = setTimeout(() => {
      setToast(null)
      toastTimerRef.current = null
    }, 2800)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current)
        toastTimerRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'l') {
        event.preventDefault()
        toggleTheme()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [toggleTheme])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', settings.theme === 'dark')
    root.dataset.theme = settings.theme
    root.style.colorScheme = settings.theme
  }, [settings.theme])

  const motionEnabled = settings.motionEnabled && !prefersReducedMotion
  const isDark = settings.theme === 'dark'

  const value = useMemo<UIEnv>(
    () => ({
      theme: settings.theme,
      isDark,
      toggleTheme,
      setTheme,
      motionEnabled,
      toggleMotion,
      setMotionEnabled,
      prefersReducedMotion,
      triggerToast,
    }),
    [
      isDark,
      motionEnabled,
      prefersReducedMotion,
      setMotionEnabled,
      setTheme,
      settings.theme,
      toggleMotion,
      toggleTheme,
      triggerToast,
    ],
  )

  return (
    <UIEnvContext.Provider value={value}>
      {children}
      {toast && (
        <div
          role={toast.tone === 'error' ? 'alert' : 'status'}
          aria-live={toast.tone === 'error' ? 'assertive' : 'polite'}
          className={`fixed bottom-5 right-5 z-[70] px-4 py-2.5 rounded-xl border text-[11px] shadow-2xl flex items-center gap-2 ${
            motionEnabled ? 'animate-pop-in' : ''
          } ${
            toast.tone === 'error'
              ? isDark
                ? 'bg-[#160B0B] border-rose-400/35 text-rose-100'
                : 'bg-[#1A0B0B] border-rose-300/30 text-rose-50'
              : isDark
                ? 'bg-[#0A0F17] border-[#BBE9F4]/25 text-[#F0F9FC]'
                : 'bg-[#080C12] border-[#BBE9F4]/20 text-[#F0F9FC]'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertTriangle className="w-3.5 h-3.5 text-rose-300 shrink-0" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 text-[#BBE9F4] shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </UIEnvContext.Provider>
  )
}

export function useUIEnv(): UIEnv {
  const value = useContext(UIEnvContext)
  if (!value) {
    throw new Error('useUIEnv must be used within a UIEnvProvider')
  }
  return value
}
