export type DisallowedExternalUrlReason = 'invalid-url' | 'not-github-com'

export class DisallowedExternalUrlError extends Error {
  readonly reason: DisallowedExternalUrlReason

  constructor(reason: DisallowedExternalUrlReason) {
    super('Only github.com URLs can be opened externally')
    this.name = 'DisallowedExternalUrlError'
    this.reason = reason
  }
}

export function validateGithubExternalUrl(rawUrl: string): string {
  let parsed: URL
  try {
    parsed = new URL(rawUrl.trim())
  } catch {
    throw new DisallowedExternalUrlError('invalid-url')
  }

  if (
    parsed.protocol !== 'https:' ||
    parsed.hostname !== 'github.com' ||
    parsed.username !== '' ||
    parsed.password !== '' ||
    parsed.port !== ''
  ) {
    throw new DisallowedExternalUrlError('not-github-com')
  }

  return parsed.toString()
}

export interface ExternalLinkOpener {
  openUrl: (url: string) => Promise<{ url: string; opened: true }>
}

export interface ExternalLinkOpenerDependencies {
  openExternal: (url: string) => Promise<unknown> | unknown
}

export function createExternalLinkOpener(
  dependencies: ExternalLinkOpenerDependencies,
): ExternalLinkOpener {
  return {
    openUrl: async (url) => {
      const validated = validateGithubExternalUrl(url)
      await dependencies.openExternal(validated)
      return { url: validated, opened: true }
    },
  }
}
