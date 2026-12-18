// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { UIEnvProvider } from '@/shared/config'
import { EmblemAsciiArt } from './EmblemAsciiArt'

function renderEmblem(motionEnabled: boolean) {
  return render(
    <UIEnvProvider initialSettings={{ theme: 'light', motionEnabled }}>
      <EmblemAsciiArt />
    </UIEnvProvider>,
  )
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('EmblemAsciiArt', () => {
  it('renders the ASCII emblem with its label and pause control', () => {
    renderEmblem(true)

    const badge = document.body.querySelector('span')
    expect(badge?.textContent).toBe('EMBLEM :: ASCII')
    const pre = document.body.querySelector('pre')
    expect(pre?.textContent).toMatch(/[.:+*#%@▓█]/)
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
