// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { UIEnvProvider } from '@/shared/config'
import { EmblemAsciiArt } from './EmblemAsciiArt'

function renderEmblem(motionEnabled: boolean, theme: 'light' | 'dark' = 'light') {
  return render(
    <UIEnvProvider initialSettings={{ theme, motionEnabled }}>
      <EmblemAsciiArt />
    </UIEnvProvider>,
  )
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('EmblemAsciiArt', () => {
  it('renders the ASCII emblem without a frame or label', () => {
    for (const theme of ['light', 'dark'] as const) {
      renderEmblem(true, theme)

      expect(document.body.textContent).not.toContain('EMBLEM :: ASCII')
      const pre = document.body.querySelector('pre')
      expect(pre?.textContent).toMatch(/[.:+*#%@▓█]/)
      const container = pre?.parentElement
      expect(container?.className).toBe('group relative px-4 py-5 select-none')

      cleanup()
    }
  })

  it('toggles the sheen animation with the pause control', () => {
    renderEmblem(true)

    const pauseButton = document.body.querySelector(
      'button[aria-label="Pause sheen animation"]',
    ) as HTMLButtonElement
    expect(pauseButton).not.toBeNull()

    fireEvent.click(pauseButton)
    expect(pauseButton.getAttribute('aria-label')).toBe('Resume sheen animation')
    expect(pauseButton.title).toBe('Resume sheen animation')

    fireEvent.click(pauseButton)
    expect(pauseButton.getAttribute('aria-label')).toBe('Pause sheen animation')
  })

  it('runs the sheen animation loop when motion is enabled', () => {
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 1)
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {})

    renderEmblem(true)

    expect(rafSpy).toHaveBeenCalled()
  })

  it('renders a static emblem without scheduling animation when motion is disabled', () => {
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 1)
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {})

    renderEmblem(false)

    expect(rafSpy).not.toHaveBeenCalled()
    const staticText = document.body.querySelector('pre')?.textContent
    expect(staticText).toBeTruthy()

    // Re-rendering the same static state keeps the rendered glyphs unchanged.
    cleanup()
    renderEmblem(false)
    expect(document.body.querySelector('pre')?.textContent).toBe(staticText)
  })
})
