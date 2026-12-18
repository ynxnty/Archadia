import type { WebContents } from 'electron'
import { describe, expect, it, vi } from 'vitest'
import { attachNavigationPolicy, classifyNavigation } from './navigation'

describe('classifyNavigation', () => {
  it('allows the app URL and its hash routes', () => {
    expect(
      classifyNavigation(
        'file:///app/out/renderer/index.html',
        'file:///app/out/renderer/index.html',
      ),
    ).toBe('allow')
    expect(
      classifyNavigation(
        'file:///app/out/renderer/index.html#/workspaces/1',
        'file:///app/out/renderer/index.html',
      ),
    ).toBe('allow')
    expect(classifyNavigation('http://localhost:5173/workspaces/1', 'http://localhost:5173/')).toBe(
      'allow',
    )
  })

  it('sends external http and https URLs to the browser', () => {
    expect(classifyNavigation('https://github.com/ynxnty/Archadia', 'file:///app/index.html')).toBe(
      'open-external',
    )
    expect(classifyNavigation('http://example.com/docs', 'http://localhost:5173/')).toBe(
      'open-external',
    )
  })

  it('blocks non-web schemes and other local files', () => {
    expect(classifyNavigation('javascript:alert(1)', 'file:///app/index.html')).toBe('block')
    expect(classifyNavigation('file:///etc/passwd', 'file:///app/index.html')).toBe('block')
    expect(classifyNavigation('not a url', 'file:///app/index.html')).toBe('block')
  })
})

describe('attachNavigationPolicy', () => {
  it('prevents external navigation, opens it externally, and denies new windows', () => {
    const listeners = new Map<
      string,
      (event: { preventDefault: () => void }, url: string) => void
    >()
    let windowOpenHandler: ((details: { url: string }) => { action: 'deny' }) | undefined
    const fakeWebContents = {
      on: vi.fn(
        (event: string, listener: (event: { preventDefault: () => void }, url: string) => void) => {
          listeners.set(event, listener)
        },
      ),
      setWindowOpenHandler: vi.fn((handler: (details: { url: string }) => { action: 'deny' }) => {
        windowOpenHandler = handler
      }),
    } as unknown as WebContents
    const openExternal = vi.fn()

    attachNavigationPolicy(fakeWebContents, 'file:///app/index.html', openExternal)

    const preventDefault = vi.fn()
    listeners.get('will-navigate')?.({ preventDefault }, 'https://example.com')
    expect(preventDefault).toHaveBeenCalledTimes(1)
    expect(openExternal).toHaveBeenCalledWith('https://example.com')

    const preventAgain = vi.fn()
    listeners.get('will-navigate')?.({ preventDefault: preventAgain }, 'file:///app/index.html#/')
    expect(preventAgain).not.toHaveBeenCalled()

    expect(windowOpenHandler?.({ url: 'https://github.com' })).toEqual({ action: 'deny' })
    expect(openExternal).toHaveBeenCalledWith('https://github.com')

    const webviewPrevent = vi.fn()
    const willAttach = listeners.get('will-attach-webview')
    willAttach?.({ preventDefault: webviewPrevent }, '')
    expect(webviewPrevent).toHaveBeenCalledTimes(1)
    expect(windowOpenHandler?.({ url: 'javascript:alert(1)' })).toEqual({ action: 'deny' })
    expect(openExternal).toHaveBeenCalledTimes(2)
  })
})
