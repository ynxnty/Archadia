export const GITHUB_AUTH_METHODS = ['pat', 'gh-cli', 'unauthenticated'] as const

export type GithubAuthMethod = (typeof GITHUB_AUTH_METHODS)[number]

export const GITHUB_PAT_STORAGES = ['keychain', 'memory'] as const

export type GithubPatStorage = (typeof GITHUB_PAT_STORAGES)[number]

export interface GithubAuthStatus {
  authenticated: boolean
  method: GithubAuthMethod
  keyringAvailable: boolean
  pat: {
    configured: boolean
    storage: GithubPatStorage | null
  }
  ghCli: {
    available: boolean
    authenticated: boolean
  }
}
