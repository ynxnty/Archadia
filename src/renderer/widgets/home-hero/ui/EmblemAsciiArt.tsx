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
    <div ref={containerRef} className="group relative px-4 py-5 select-none">
      <button
        type="button"
        onClick={() => setIsPaused((p) => !p)}
        title={pauseTitle}
        aria-label={pauseTitle}
        className={`absolute top-3 right-3 z-10 p-1 rounded-full cursor-pointer outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#2B8B84] ${
          motionEnabled ? 'transition-opacity duration-200' : ''
        } ${
          isPaused
            ? 'opacity-100'
            : 'opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto'
        } ${
          isDark
            ? 'text-[#9AB6C4] hover:text-[#BBE9F4] hover:bg-white/10'
            : 'text-slate-500 hover:text-[#243D78] hover:bg-slate-900/[0.06]'
        }`}
      >
        {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
      </button>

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
