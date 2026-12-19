import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { createInMemoryDatabase } from '../db/database'
import { createWorkspaceRepository } from '../db/repositories/workspaces'
import { workspaceSettings, workspaces } from '../db/schema'
import { NotAGitRepositoryError } from './errors'
import { createWorkspaceService } from './service'

const tempDirectories: string[] = []

afterEach(() => {
  for (const directory of tempDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

function createTempDirectory(): string {
  const directory = mkdtempSync(join(tmpdir(), 'archadia-workspace-'))
  tempDirectories.push(directory)
  return directory
}

function createGitRepository(origin?: string): string {
  const directory = createTempDirectory()
  execFileSync('git', ['init', '-q', directory])
  if (origin) {
    execFileSync('git', ['-C', directory, 'remote', 'add', 'origin', origin])
  }
  return realpathSync(directory)
}

function setupService() {
  const connection = createInMemoryDatabase()
  const repository = createWorkspaceRepository(connection.db)
  let counter = 0
  let tick = 0
  const service = createWorkspaceService({
    repository,
    now: () => new Date(Date.UTC(2026, 0, 1, 0, 0, tick++)),
    generateId: () => `workspace-${++counter}`,
  })

  return { connection, repository, service }
}

describe('workspace service', () => {
  it('normalizes a subdirectory to the repository root and detects GitHub origin', async () => {
    const { connection, service } = setupService()
    try {
      const root = createGitRepository('https://github.com/acme/archadia.git')
      const subdirectory = join(root, 'packages', 'collector-core')
      mkdirSync(subdirectory, { recursive: true })

      const result = await service.register(subdirectory)

      expect(result).toMatchObject({
        normalized: true,
        alreadyRegistered: false,
        workspace: {
          id: 'workspace-1',
          localPath: root,
          name: 'archadia',
          owner: 'acme',
          issueIntegrationEnabled: true,
          createdAt: '2026-01-01T00:00:00.000Z',
          lastOpenedAt: '2026-01-01T00:00:00.000Z',
        },
      })
    } finally {
      connection.close()
    }
  })

  it('registers the repository root without reporting normalization', async () => {
    const { connection, service } = setupService()
    try {
      const root = createGitRepository('git@github.com:acme/payment-core.git')

      const result = await service.register(root)

      expect(result.normalized).toBe(false)
      expect(result.workspace).toMatchObject({
        localPath: root,
        name: 'payment-core',
        owner: 'acme',
        issueIntegrationEnabled: true,
      })
    } finally {
      connection.close()
    }
  })

  it('rejects directories that are not Git repositories with a typed error', async () => {
    const { connection, service } = setupService()
    try {
      const directory = createTempDirectory()

      const error = await service.register(directory).catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(NotAGitRepositoryError)
      expect(error).toMatchObject({
        name: 'NotAGitRepositoryError',
        reason: 'not-a-git-repository',
      })
    } finally {
      connection.close()
    }
  })

  it('rejects missing paths and files with typed reasons', async () => {
    const { connection, service } = setupService()
    try {
      const directory = createTempDirectory()
      const filePath = join(directory, 'file.txt')
      writeFileSync(filePath, 'not a directory')

      await expect(service.register(join(directory, 'missing'))).rejects.toMatchObject({
        reason: 'path-not-found',
      })
      await expect(service.register(filePath)).rejects.toMatchObject({
        reason: 'not-a-directory',
      })
    } finally {
      connection.close()
    }
  })

  it('returns the existing workspace when the same repository is registered twice', async () => {
    const { connection, service } = setupService()
    try {
      const root = createGitRepository('https://github.com/acme/archadia.git')
      const subdirectory = join(root, 'src')
      mkdirSync(subdirectory)

      const first = await service.register(root)
      const duplicate = await service.register(subdirectory)

      expect(duplicate.alreadyRegistered).toBe(true)
      expect(duplicate.normalized).toBe(true)
      expect(duplicate.workspace.id).toBe(first.workspace.id)
      expect(duplicate.workspace.createdAt).toBe(first.workspace.createdAt)
      expect(duplicate.workspace.lastOpenedAt).not.toBe(first.workspace.lastOpenedAt)
      expect(service.list()).toHaveLength(1)
    } finally {
      connection.close()
    }
  })

  it('returns the existing workspace when registered through an alias path', async () => {
    const { connection, service } = setupService()
    try {
      const root = createGitRepository('https://github.com/acme/archadia.git')
      const aliasParent = createTempDirectory()
      const alias = join(aliasParent, 'alias')
      symlinkSync(root, alias, process.platform === 'win32' ? 'junction' : 'dir')

      const first = await service.register(root)
      const duplicate = await service.register(alias)

      expect(duplicate.alreadyRegistered).toBe(true)
      expect(duplicate.normalized).toBe(false)
      expect(duplicate.workspace.id).toBe(first.workspace.id)
      expect(duplicate.workspace.localPath).toBe(first.workspace.localPath)
      expect(service.list()).toHaveLength(1)
    } finally {
      connection.close()
    }
  })

  it('disables Issue/PR integration for non-GitHub origins', async () => {
    const { connection, service } = setupService()
    try {
      const root = createGitRepository('https://gitlab.com/acme/payment-core.git')

      const result = await service.register(root)

      expect(result.workspace).toMatchObject({
        owner: null,
        name: basename(root),
        issueIntegrationEnabled: false,
      })
    } finally {
      connection.close()
    }
  })

  it('disables Issue/PR integration when the repository has no origin', async () => {
    const { connection, service } = setupService()
    try {
      const root = createGitRepository()

      const result = await service.register(root)

      expect(result.workspace).toMatchObject({
        owner: null,
        name: basename(root),
        issueIntegrationEnabled: false,
      })
    } finally {
      connection.close()
    }
  })

  it('lists workspaces ordered by most recently opened', async () => {
    const { connection, service } = setupService()
    try {
      const firstRoot = createGitRepository('https://github.com/acme/first.git')
      const secondRoot = createGitRepository('https://github.com/acme/second.git')

      await service.register(firstRoot)
      await service.register(secondRoot)
      await service.register(firstRoot)

      expect(service.list().map((workspace) => workspace.name)).toEqual(['first', 'second'])
    } finally {
      connection.close()
    }
  })

  it('removes a workspace together with all workspace-scoped rows', async () => {
    const { connection, service } = setupService()
    try {
      const root = createGitRepository('https://github.com/acme/archadia.git')
      const otherRoot = createGitRepository('https://github.com/acme/other.git')
      const target = (await service.register(root)).workspace
      await service.register(otherRoot)

      connection.db
        .insert(workspaceSettings)
        .values({ workspaceId: target.id, adrDirectory: 'docs/decisions' })
        .run()

      expect(service.remove(target.id)).toBe(true)
      expect(service.remove('missing-workspace')).toBe(false)

      const remainingWorkspaces = connection.db.select().from(workspaces).all()
      const remainingSettings = connection.db.select().from(workspaceSettings).all()
      expect(remainingWorkspaces.map((workspace) => workspace.name)).toEqual(['other'])
      expect(remainingSettings).toEqual([])
    } finally {
      connection.close()
    }
  })
})
