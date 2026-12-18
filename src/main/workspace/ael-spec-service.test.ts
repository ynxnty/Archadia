import {
  type AelSpecLoadResult,
  type AelSpecSnapshot,
  SUPPORTED_AEL_VERSION,
} from '@shared-contracts/domain'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createInMemoryDatabase } from '../db/database'
import { createAelSpecRepository } from '../db/repositories/ael-spec'
import { createWorkspaceRepository } from '../db/repositories/workspaces'
import { createAelSpecService } from './ael-spec-service'
import { WorkspaceNotFoundError } from './errors'

const openDatabases: Array<{ close: () => void }> = []

afterEach(() => {
  for (const database of openDatabases.splice(0)) {
    database.close()
  }
})

function createSnapshot(): AelSpecSnapshot {
  return {
    components: [
      {
        id: 'renderer_fsd',
        title: 'Renderer FSD',
        statement: 'Presents the cockpit.',
        description: null,
        parent: null,
        external: false,
        runtime: 'electron_renderer',
        visibility: 'public',
        forbids: ['main_process'],
      },
    ],
    bindings: [
      {
        componentId: 'renderer_fsd',
        owns: ['src/renderer/**'],
        packages: [],
        ownPurposes: {},
      },
    ],
    uses: [
      {
        sourceComponentId: 'renderer_fsd',
        targetComponentId: 'orpc_bridge',
        purpose: 'Calls Main via oRPC.',
        via: ['renderer_main_rpc'],
      },
    ],
    invariants: [
      {
        id: 'workspace_read_only',
        title: 'Read-only',
        statement: 'Never write to workspace.',
        category: 'security',
        scope: ['renderer_fsd'],
      },
    ],
    flows: [
      {
        id: 'workspace_registration',
        title: 'Workspace registration',
        statement: 'Registers a workspace.',
        description: null,
        mode: 'pipeline',
        trigger: null,
        steps: [{ target: { kind: 'operation', id: 'main_process::register' }, action: null }],
        preserves: ['workspace_read_only'],
      },
    ],
  }
}

function readyResult(): AelSpecLoadResult {
  return {
    status: 'ready',
    aelVersion: SUPPORTED_AEL_VERSION,
    supportedVersion: SUPPORTED_AEL_VERSION,
    errorCode: null,
    errorMessage: null,
    snapshot: createSnapshot(),
  }
}

function setup(loadSpec: (input: { rootPath: string }) => Promise<AelSpecLoadResult>) {
  const database = createInMemoryDatabase()
  openDatabases.push(database)
  const workspaceRepository = createWorkspaceRepository(database.db)
  workspaceRepository.create({
    id: 'workspace-1',
    localPath: '/tmp/archadia-workspace',
    name: 'archadia',
    owner: 'ynxnty',
    issueIntegrationEnabled: true,
    createdAt: '2026-12-18T00:00:00.000Z',
    lastOpenedAt: '2026-12-18T00:00:00.000Z',
  })
  const repository = createAelSpecRepository(database.db)
  const service = createAelSpecService({
    repository,
    findWorkspace: (id) => workspaceRepository.findById(id),
    loadSpec,
    now: () => new Date('2026-12-18T12:00:00.000Z'),
  })
  return { database, repository, workspaceRepository, service }
}

describe('AEL spec service and repository', () => {
  it('persists a ready snapshot and reads it back without running the worker again', async () => {
    const loadSpec = vi.fn(async () => readyResult())
    const { database, service } = setup(loadSpec)

    const loaded = await service.get('workspace-1')
    expect(loadSpec).toHaveBeenCalledTimes(1)
    expect(loadSpec).toHaveBeenCalledWith({ rootPath: '/tmp/archadia-workspace' })
    expect(loaded).toMatchObject({
      workspaceId: 'workspace-1',
      status: 'ready',
      aelVersion: '0.3.0',
      errorCode: null,
      errorMessage: null,
      loadedAt: '2026-12-18T12:00:00.000Z',
      snapshot: createSnapshot(),
    })

    const secondLoad = vi.fn(async () => readyResult())
    const workspaceRepository = createWorkspaceRepository(database.db)
    const secondService = createAelSpecService({
      repository: createAelSpecRepository(database.db),
      findWorkspace: (id) => workspaceRepository.findById(id),
      loadSpec: secondLoad,
    })
    const persisted = await secondService.get('workspace-1')
    expect(secondLoad).not.toHaveBeenCalled()
    expect(persisted).toEqual(loaded)
  })

  it('persists distinct error states and clears any previous snapshot', async () => {
    const results: AelSpecLoadResult[] = [
      readyResult(),
      {
        status: 'no-spec',
        aelVersion: null,
        supportedVersion: SUPPORTED_AEL_VERSION,
        errorCode: null,
        errorMessage: null,
        snapshot: null,
      },
      {
        status: 'unsupported-version',
        aelVersion: '0.4.0',
        supportedVersion: SUPPORTED_AEL_VERSION,
        errorCode: 'UNSUPPORTED_AEL_VERSION',
        errorMessage: 'AEL 0.4.0 is not supported; expected 0.3.0',
        snapshot: null,
      },
      {
        status: 'validation-failed',
        aelVersion: '0.3.0',
        supportedVersion: SUPPORTED_AEL_VERSION,
        errorCode: 'AEL_VALIDATION_FAILED',
        errorMessage: 'ael map --json at components: Invalid input',
        snapshot: null,
      },
      {
        status: 'cli-error',
        aelVersion: '0.3.0',
        supportedVersion: SUPPORTED_AEL_VERSION,
        errorCode: 'AEL_EXIT_CODE',
        errorMessage: 'The AEL CLI exited with status "failure"',
        snapshot: null,
      },
    ]
    let index = 0
    const loadSpec = vi.fn(async () => {
      const result = results[index]
      index += 1
      if (!result) {
        throw new Error('Unexpected loadSpec call')
      }
      return result
    })
    const { repository, service } = setup(loadSpec)

    for (let step = 0; step < results.length; step += 1) {
      const view = await service.refresh('workspace-1')
      const expected = results[step]
      expect(view.status).toBe(expected?.status)
      expect(view.errorCode).toBe(expected?.errorCode)
      expect(view.errorMessage).toBe(expected?.errorMessage)
      if (expected?.status === 'ready') {
        expect(view.snapshot).not.toBeNull()
      } else {
        expect(view.snapshot).toBeNull()
      }
      expect(repository.get('workspace-1')).toEqual(view)
    }
  })

  it('converts a worker failure into a cli-error view', async () => {
    const { service } = setup(async () => {
      throw new Error('worker unavailable')
    })

    const view = await service.refresh('workspace-1')
    expect(view).toMatchObject({
      status: 'cli-error',
      errorCode: 'WORKER_UNAVAILABLE',
      errorMessage: 'The background worker is unavailable',
      snapshot: null,
    })
  })

  it('reloads only when watch events report .ael changes', async () => {
    let counter = 0
    const loadSpec = vi.fn(async (): Promise<AelSpecLoadResult> => {
      counter += 1
      const baseSnapshot = createSnapshot()
      const baseComponent = baseSnapshot.components[0]
      if (!baseComponent) {
        throw new Error('Expected fixture component')
      }
      return {
        ...readyResult(),
        snapshot: {
          ...baseSnapshot,
          components: [
            {
              ...baseComponent,
              statement: `Statement ${counter}`,
            },
          ],
        },
      }
    })
    const { service } = setup(loadSpec)

    const first = await service.refresh('workspace-1')
    expect(first.snapshot?.components[0]?.statement).toBe('Statement 1')

    await expect(service.handleWatchEvent('workspace-1', 'branch')).resolves.toBeUndefined()
    expect(loadSpec).toHaveBeenCalledTimes(1)

    const reloaded = await service.handleWatchEvent('workspace-1', 'ael')
    expect(loadSpec).toHaveBeenCalledTimes(2)
    expect(reloaded?.snapshot?.components[0]?.statement).toBe('Statement 2')
  })

  it('throws a typed not found error for unknown workspaces', async () => {
    const { service } = setup(async () => readyResult())

    await expect(service.refresh('missing')).rejects.toBeInstanceOf(WorkspaceNotFoundError)
  })
})
