import type { GithubAuthMethod, GithubAuthStatus } from '@shared-contracts/domain'
import type { GhCliProbe } from '../gh-cli/token'
import type { PatStore } from '../keychain/pat-store'

export interface GithubAccessToken {
  method: 'pat' | 'gh-cli'
  token: string
}

export interface AuthService {
  getStatus: () => Promise<GithubAuthStatus>
  setPat: (token: string) => Promise<GithubAuthStatus>
  removePat: () => Promise<GithubAuthStatus>
  getAccessToken: () => Promise<GithubAccessToken | null>
}

export interface AuthServiceDependencies {
  patStore: PatStore
  probeGhCli: () => Promise<GhCliProbe>
}

function resolveAuthMethod(patConfigured: boolean, ghAuthenticated: boolean): GithubAuthMethod {
  if (patConfigured) {
    return 'pat'
  }
  if (ghAuthenticated) {
    return 'gh-cli'
  }
  return 'unauthenticated'
}

function validatePat(token: string): string {
  const normalized = token.trim()
  if (normalized.length === 0 || normalized.length > 4096 || /\s/.test(normalized)) {
    throw new Error('Invalid GitHub personal access token')
  }
  return normalized
}

export function createAuthService(dependencies: AuthServiceDependencies): AuthService {
  const { patStore, probeGhCli } = dependencies

  const getStatus = async (): Promise<GithubAuthStatus> => {
    const patStatus = patStore.getStatus()
    const ghProbe = await probeGhCli()
    const method = resolveAuthMethod(patStatus.configured, ghProbe.authenticated)

    return {
      authenticated: method !== 'unauthenticated',
      method,
      keyringAvailable: patStore.isKeyringAvailable(),
      pat: patStatus,
      ghCli: {
        available: ghProbe.available,
        authenticated: ghProbe.authenticated,
      },
    }
  }

  return {
    getStatus,
    setPat: async (token) => {
      patStore.setPat(validatePat(token))
      return getStatus()
    },
    removePat: async () => {
      patStore.removePat()
      return getStatus()
    },
    getAccessToken: async () => {
      const pat = patStore.getPat()
      if (pat) {
        return { method: 'pat', token: pat }
      }

      const ghProbe = await probeGhCli()
      if (ghProbe.token) {
        return { method: 'gh-cli', token: ghProbe.token }
      }

      return null
    },
  }
}
