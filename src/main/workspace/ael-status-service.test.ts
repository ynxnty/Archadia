import { type AelStatusCheckResult, SUPPORTED_AEL_VERSION } from '@shared-contracts/domain'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createInMemoryDatabase } from '../db/database'
import { createAelStatusRepository } from '../db/repositories/ael-status'
import { createWorkspaceRepository } from '../db/repositories/workspaces'
import { createAelStatusService } from './ael-status-service'
import { WorkspaceNotFoundError } from './errors'

const openDatabases: Array<{ close: () => void }> = []

afterEach(() => {
  for (const database of openDatabases.splice(0)) {
    database.close()
  }
})

function fixtureResult(overrides: Partial<AelStatusCheckResult> = {}): AelStatusCheckResult {
  return {
    status: 'valid',
    violationCount: 0,
    aelVersion: '0.3.0',
    supportedVersion: SUPPORTED_AEL_VERSION,
    errorCode: null,
    errorMessage: null,
    ...overrides,
  }
}

function setup(checkStatus: (input: { rootPath: string }) => Promise<AelStatusCheckResult>) {
  const database = createInMemoryDatabase()
  openDatabases.push(database)
  const workspaceRepository = createWorkspaceRepository(database.db)
  workspaceRepository.create({
    id: 'workspace-1',
    localPath: '/tmp/archadia-status',
    name: 'archadia',
    owner: 'ynxnty',
    issueIntegrationEnabled: true,
    createdAt: '2026-12-18T00:00:00.000Z',
    lastOpenedAt: '2026-12-18T00:00:00.000Z',
  })
  const repository = createAelStatusRepository(database.db)
  const service = createAelStatusService({
    repository,
    findWorkspace: (id) => workspaceRepository.findById(id),
    checkStatus,
    now: () => new Date('2026-12-18T12:00:00.000Z'),
  })
  return { database, repository, service }
}

describe('AEL status service and repository', () => {
  it('persists a violation result and reuses it without rerunning the worker', async () => {
    const checkStatus = vi.fn(async () =>
      fixtureResult({ status: 'violations', violationCount: 3 }),
    )
    const { database, service } = setup(checkStatus)

    const loaded = await service.get('workspace-1')
    expect(checkStatus).toHaveBeenCalledWith({ rootPath: '/tmp/archadia-status' })
    expect(loaded).toEqual({
      workspaceId: 'workspace-1',
      status: 'violations',
      violationCount: 3,
      aelVersion: '0.3.0',
      supportedVersion: '0.3.0',
      errorCode: null,
      errorMessage: null,
      checkedAt: '2026-12-18T12:00:00.000Z',
    })

    const secondCheck = vi.fn(async () => fixtureResult())
    const workspaceRepository = createWorkspaceRepository(database.db)
    const secondService = createAelStatusService({
      repository: createAelStatusRepository(database.db),
      findWorkspace: (id) => workspaceRepository.findById(id),
      checkStatus: secondCheck,
    })
    await expect(secondService.get('workspace-1')).resolves.toEqual(loaded)
    expect(secondCheck).not.toHaveBeenCalled()
  })

  it('reruns only for .ael watch events and records worker failures', async () => {
    let counter = 0
    const checkStatus = vi.fn(async (): Promise<AelStatusCheckResult> => {
      counter += 1
      if (counter === 3) {
        throw new Error('worker unavailable')
      }
      return fixtureResult({
        status: counter === 1 ? 'valid' : 'violations',
        violationCount: counter === 1 ? 0 : counter,
      })
    })
    const { service } = setup(checkStatus)

    await expect(service.handleWatchEvent('workspace-1', 'adr')).resolves.toBeUndefined()
    expect(checkStatus).not.toHaveBeenCalled()

    await expect(service.handleWatchEvent('workspace-1', 'ael')).resolves.toMatchObject({
      status: 'valid',
      violationCount: 0,
    })
    await expect(service.handleWatchEvent('workspace-1', 'ael')).resolves.toMatchObject({
      status: 'violations',
      violationCount: 2,
    })
    await expect(service.refresh('workspace-1')).resolves.toMatchObject({
      status: 'cli-error',
      violationCount: 0,
      errorCode: 'WORKER_UNAVAILABLE',
    })
  })

  it('throws a typed not found error for unknown workspaces', async () => {
    const { service } = setup(async () => fixtureResult())
    await expect(service.refresh('missing')).rejects.toBeInstanceOf(WorkspaceNotFoundError)
  })
})
