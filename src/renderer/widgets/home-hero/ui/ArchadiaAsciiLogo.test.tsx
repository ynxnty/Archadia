// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { UIEnvProvider } from '@/shared/config'
import { ArchadiaAsciiLogo } from './ArchadiaAsciiLogo'

function renderLogo(motionEnabled: boolean) {
  return render(
    <UIEnvProvider initialSettings={{ theme: 'light', motionEnabled }}>
      <ArchadiaAsciiLogo />
    </UIEnvProvider>,
  )
}

afterEach(() => {
  cleanup()
})

describe('ArchadiaAsciiLogo', () => {
  it('renders the ARCHADIA glyph matrix as an accessible image', () => {
    renderLogo(true)

    const logo = screen.getByRole('img', { name: 'Archadia' })
    expect(logo.querySelectorAll('text').length).toBeGreaterThan(0)
    expect(logo.textContent).toContain('@')
    expect(logo.textContent).toContain('=')
  })

  it('animates the sheen and renders the animated overlay when motion is enabled', () => {
    const { container } = renderLogo(true)

    expect(container.querySelectorAll('animate')).toHaveLength(2)
    const sheenTexts = container.querySelectorAll('text[fill="url(#ascii-matrix-sheen)"]')
    expect(sheenTexts.length).toBeGreaterThan(0)
  })

  it('renders a static wordmark when animation is disabled', () => {
    const { container } = renderLogo(false)

    expect(container.querySelectorAll('animate')).toHaveLength(0)
    expect(container.querySelectorAll('text[fill="url(#ascii-matrix-sheen)"]')).toHaveLength(0)
    expect(
      container.querySelectorAll('text[fill="url(#ascii-matrix-grad)"]').length,
    ).toBeGreaterThan(0)
  })
})
