import { Pause, Play } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useUIEnv } from '@/shared/config'
import { renderEmblemRows } from '@/shared/lib'

export function EmblemAsciiArt() {
  const { isDark, motionEnabled } = useUIEnv()
  const [isPaused, setIsPaused] = useState(false)
  const [phase, setPhase] = useState(0.35)
  const pointerRef = useRef({ x: 0, y: 0, active: false })
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = containerRef.current
    if (!element || !motionEnabled) {
      pointerRef.current = { x: 0, y: 0, active: false }
      return
    }

    const handleMouseMove = (event: MouseEvent) => {
      const rect = element.getBoundingClientRect()
      pointerRef.current = {
        x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
        y: ((event.clientY - rect.top) / rect.height) * 2 - 1,
        active: true,
      }
    }
    const handleMouseLeave = () => {
      pointerRef.current = { x: 0, y: 0, active: false }
    }

    element.addEventListener('mousemove', handleMouseMove)
    element.addEventListener('mouseleave', handleMouseLeave)
    return () => {
      element.removeEventListener('mousemove', handleMouseMove)
      element.removeEventListener('mouseleave', handleMouseLeave)
    }
  }, [motionEnabled])

  useEffect(() => {
    if (!motionEnabled || isPaused) {
      return
    }
    let rafId = 0
    let last = performance.now()
    const loop = (now: number) => {
      if (now - last >= 42) {
        const dt = (now - last) / 1000
        last = now
        setPhase((p) => (p + dt * 0.65) % 1)
      }
      rafId = requestAnimationFrame(loop)
    }
    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [motionEnabled, isPaused])

  const rows = useMemo(
    () =>
      renderEmblemRows({
        phase,
        isDark,
        motionEnabled,
        pointer: pointerRef.current,
      }),
    [phase, isDark, motionEnabled],
  )

  const pauseTitle = isPaused ? 'Resume sheen animation' : 'Pause sheen animation'

  return (
    <div
      ref={containerRef}
      className={`relative rounded-2xl backdrop-blur-md border px-4 py-5 overflow-hidden select-none ${
        motionEnabled ? 'transition-colors duration-300' : ''
      } ${
        isDark
          ? 'bg-[#070B11]/82 border-white/[0.08] shadow-[inset_0_0_54px_rgba(43,139,132,0.14)]'
          : 'bg-white/75 border-slate-200/85 shadow-[inset_0_0_36px_rgba(36,61,120,0.06)]'
      }`}
    >
      <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
        <span
          className={`px-2 py-0.5 rounded-full border text-[9.5px] font-semibold tracking-wider ${
            isDark
              ? 'bg-[#080C12]/90 border-white/[0.08] text-[#BBE9F4]'
              : 'bg-white/90 border-slate-200/80 text-[#243D78]'
          }`}
        >
          EMBLEM :: ASCII
        </span>
        <button
          type="button"
          onClick={() => setIsPaused((p) => !p)}
          title={pauseTitle}
          aria-label={pauseTitle}
          className={`p-1 rounded-full border cursor-pointer ${
            motionEnabled ? 'transition-colors' : ''
          } ${
            isDark
              ? 'bg-[#080C12]/90 hover:bg-white/10 border-white/[0.08] text-[#9AB6C4]'
              : 'bg-white/90 hover:bg-slate-100 border-slate-200/80 text-slate-600'
          }`}
        >
          {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
        </button>
      </div>

      <pre className="text-[8.5px] sm:text-[10px] leading-[1.05] tracking-[0.04em] font-bold text-center mx-auto whitespace-pre overflow-hidden">
        {rows.map((row) => (
          <div key={row.key}>
            {row.cells.map((cell) =>
              cell ? (
                <span
                  key={cell.key}
                  style={{
                    color: cell.color,
                    textShadow: cell.glow && isDark ? '0 0 8px rgba(255,255,255,0.65)' : undefined,
                  }}
                >
                  {cell.ch}
                </span>
              ) : (
                ' '
              ),
            )}
          </div>
        ))}
      </pre>
    </div>
  )
}
