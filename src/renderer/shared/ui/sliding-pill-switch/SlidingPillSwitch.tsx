import type { ComponentType, ReactNode } from 'react'
import { useUIEnv } from '@/shared/config'

export interface SlidingPillSwitchOption<TValue extends string = string> {
  value: TValue
  label: ReactNode
  icon?: ComponentType<{ className?: string }>
}

export interface SlidingPillSwitchProps<TValue extends string = string> {
  options: readonly SlidingPillSwitchOption<TValue>[]
  value: TValue
  onChange: (value: TValue) => void
  variant?: 'surface' | 'brand'
  widthClass?: string
  ariaLabel?: string
}

export function SlidingPillSwitch<TValue extends string = string>({
  options,
  value,
  onChange,
  variant = 'surface',
  widthClass = 'w-[268px]',
  ariaLabel,
}: SlidingPillSwitchProps<TValue>) {
  const { isDark, motionEnabled } = useUIEnv()
  const activeIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  )
  const optionCount = Math.max(1, options.length)
  const isBrand = variant === 'brand'

  return (
    <fieldset
      aria-label={ariaLabel}
      className={`relative grid p-1 m-0 min-w-0 border shrink-0 ${
        motionEnabled ? 'transition-colors duration-300' : ''
      } ${isBrand ? 'rounded-full' : 'rounded-xl'} ${widthClass} ${
        isDark
          ? 'bg-[#080C12] border-white/[0.07]'
          : 'bg-slate-100/90 border-slate-200/90 shadow-inner'
      }`}
      style={{ gridTemplateColumns: `repeat(${optionCount}, minmax(0, 1fr))` }}
    >
      <div
        aria-hidden="true"
        data-testid="sliding-pill-switch-indicator"
        className={`absolute top-1 bottom-1 left-1 ${
          motionEnabled ? 'transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]' : ''
        } ${
          isBrand
            ? activeIndex === 1
              ? 'rounded-full bg-gradient-to-r from-[#2B8B84] to-[#243D78] border border-white/[0.12] shadow-sm'
              : isDark
                ? 'rounded-full bg-[#152436] border border-white/[0.10]'
                : 'rounded-full bg-[#243D78]'
            : isDark
              ? 'rounded-lg bg-[#121E2C] border border-white/[0.10] shadow-sm'
              : 'rounded-lg bg-white border border-slate-200/70 shadow-sm'
        }`}
        style={{
          width: `calc((100% - 0.5rem) / ${optionCount})`,
          transform: `translateX(${activeIndex * 100}%)`,
        }}
      />
      {options.map((option) => {
        const active = option.value === value
        const Icon = option.icon
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 py-1 text-[11px] font-semibold ${
              motionEnabled ? 'transition-colors' : ''
            } cursor-pointer ${isBrand ? 'rounded-full' : 'rounded-lg'} ${
              isBrand
                ? active
                  ? 'text-[#E8F6FA]'
                  : isDark
                    ? 'text-[#7D9CA8] hover:text-[#E8F6FA]'
                    : 'text-slate-600 hover:text-slate-900'
                : active
                  ? isDark
                    ? 'text-[#BBE9F4]'
                    : 'text-slate-900'
                  : isDark
                    ? 'text-[#7D9CA8] hover:text-[#E8F6FA]'
                    : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {Icon && <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#2B8B84]' : ''}`} />}
            <span>{option.label}</span>
          </button>
        )
      })}
    </fieldset>
  )
}
