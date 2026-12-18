// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Compass } from 'lucide-react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { UIEnvProvider } from '@/shared/config'
import { SlidingPillSwitch } from './SlidingPillSwitch'

const OPTIONS = [
  { value: 'spatial', label: 'Spatial Canvas', icon: Compass },
  { value: 'ide', label: 'Split-Pane IDE' },
] as const

afterEach(() => {
  cleanup()
})

describe('SlidingPillSwitch', () => {
  it('marks the active option and calls onChange when another option is clicked', () => {
    const onChange = vi.fn()

    render(
      <UIEnvProvider initialSettings={{ theme: 'light', motionEnabled: true }}>
        <SlidingPillSwitch options={OPTIONS} value="spatial" onChange={onChange} />
      </UIEnvProvider>,
    )

    const spatial = screen.getByRole('button', { name: 'Spatial Canvas' })
    const ide = screen.getByRole('button', { name: 'Split-Pane IDE' })
    expect(spatial.getAttribute('aria-pressed')).toBe('true')
    expect(ide.getAttribute('aria-pressed')).toBe('false')

    fireEvent.click(ide)
    expect(onChange).toHaveBeenCalledWith('ide')
  })

  it('moves the indicator to the active option', () => {
    const { rerender } = render(
      <UIEnvProvider initialSettings={{ theme: 'light', motionEnabled: true }}>
        <SlidingPillSwitch options={OPTIONS} value="spatial" onChange={() => {}} />
      </UIEnvProvider>,
    )

    const indicator = () => screen.getByTestId('sliding-pill-switch-indicator') as HTMLElement
    expect(indicator().style.transform).toBe('translateX(0%)')

    rerender(
      <UIEnvProvider initialSettings={{ theme: 'light', motionEnabled: true }}>
        <SlidingPillSwitch options={OPTIONS} value="ide" onChange={() => {}} />
      </UIEnvProvider>,
    )

    expect(indicator().style.transform).toBe('translateX(100%)')
  })

  it('uses the brand variant styling and renders icons', () => {
    render(
      <UIEnvProvider initialSettings={{ theme: 'dark', motionEnabled: true }}>
        <SlidingPillSwitch
          options={OPTIONS}
          value="ide"
          onChange={() => {}}
          variant="brand"
          widthClass="w-[236px]"
        />
      </UIEnvProvider>,
    )

    const group = screen.getByRole('group')
    expect(group.className).toContain('rounded-full')
    expect(group.className).toContain('w-[236px]')
    expect(
      screen.getByRole('button', { name: 'Spatial Canvas' }).querySelector('svg'),
    ).not.toBeNull()
  })

  it('removes transition animations when motion is disabled', () => {
    render(
      <UIEnvProvider initialSettings={{ theme: 'light', motionEnabled: false }}>
        <SlidingPillSwitch options={OPTIONS} value="spatial" onChange={() => {}} />
      </UIEnvProvider>,
    )

    const indicator = screen.getByTestId('sliding-pill-switch-indicator')
    expect(indicator.className).not.toContain('transition-all')
    expect(screen.getByRole('group').className).not.toContain('transition-colors')
  })
})
