// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { type Theme, UIEnvProvider } from '@/shared/config'
import { StatusPill, type StatusPillStatus } from './StatusPill'

function renderStatus(status: StatusPillStatus, theme: Theme = 'light') {
  return render(
    <UIEnvProvider initialSettings={{ theme, motionEnabled: true }}>
      <StatusPill status={status} />
    </UIEnvProvider>,
  )
}

afterEach(() => {
  cleanup()
})

describe('StatusPill', () => {
  it('renders the status label', () => {
    renderStatus('Proposed')
    expect(screen.getByText('Proposed')).toBeTruthy()
  })

  it('uses light theme colors by default', () => {
    renderStatus('Open')
    const pill = screen.getByText('Open')
    expect(pill.className).toContain('bg-emerald-50')
    expect(pill.className).toContain('text-emerald-700')
  })

  it('uses dark theme colors in dark theme', () => {
    renderStatus('Proposed', 'dark')
    const pill = screen.getByText('Proposed')
    expect(pill.className).toContain('bg-amber-500/15')
    expect(pill.className).toContain('text-amber-300')
  })

  it('falls back to the Draft style for unknown statuses', () => {
    renderStatus('Unknown' as StatusPillStatus)
    const pill = screen.getByText('Unknown')
    expect(pill.className).toContain('bg-slate-100')
    expect(pill.className).toContain('text-slate-600')
  })
})
