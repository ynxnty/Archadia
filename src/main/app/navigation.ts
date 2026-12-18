import type { Event, WebContents } from 'electron'

export type NavigationDecision = 'allow' | 'open-external' | 'block'

function parseUrl(value: string): URL | undefined {
  try {
    return new URL(value)
  } catch {
    return undefined
  }
}

function isInternalAppUrl(targetUrl: string, appUrl: string): boolean {
  const target = parseUrl(targetUrl)
  const app = parseUrl(appUrl)
  if (!target || !app || target.protocol !== app.protocol) {
    return false
  }

  if (app.protocol === 'file:') {
    return target.host === app.host && target.pathname === app.pathname
  }

  return target.origin === app.origin
}

export function classifyNavigation(targetUrl: string, appUrl: string): NavigationDecision {
  if (isInternalAppUrl(targetUrl, appUrl)) {
    return 'allow'
  }

  const target = parseUrl(targetUrl)
  if (target && (target.protocol === 'https:' || target.protocol === 'http:')) {
    return 'open-external'
  }

  return 'block'
}

function installNavigationGuard(
  target: Pick<WebContents, 'on' | 'setWindowOpenHandler'>,
  appUrl: string,
  openExternal: (url: string) => void,
): void {
  const handleWillNavigate = (event: Event, url: string): void => {
    const decision = classifyNavigation(url, appUrl)
    if (decision === 'allow') {
      return
    }

    event.preventDefault()
    if (decision === 'open-external') {
      openExternal(url)
    }
  }

  target.on('will-navigate', handleWillNavigate)
  target.on('will-redirect', handleWillNavigate)
  target.on('will-attach-webview', (event) => {
    event.preventDefault()
  })
  target.setWindowOpenHandler(({ url }) => {
    if (classifyNavigation(url, appUrl) === 'open-external') {
      openExternal(url)
    }
    return { action: 'deny' }
  })
}

export function attachNavigationPolicy(
  webContents: WebContents,
  appUrl: string,
  openExternal: (url: string) => void,
): void {
  installNavigationGuard(webContents, appUrl, openExternal)
}
