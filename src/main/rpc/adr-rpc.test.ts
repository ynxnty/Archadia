import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { MessageChannel } from 'node:worker_threads'
import { createORPCClient, isDefinedError, ORPCError } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import type { AppRpcClient } from '@shared-contracts/rpc'
import { afterEach, describe, expect, it } from 'vitest'
import { createInMemoryDatabase } from '../db/database'
import { createAdrSettingsRepository } from '../db/repositories/adr-settings'
import { createAppearanceSettingsRepository } from '../db/repositories/appearance-settings'
import { createWorkspaceRepository } from '../db/repositories/workspaces'
import { createAdrService } from '../workspace/adr-service'
import { createWorkspaceService } from '../workspace/service'
import { createMainRpcHandler } from './handler'
import { createMainRouter } from './router'

const tempDirectories: string[] = []
const openDatabases: Array<{ close: () => void }> = []

afterEach(() => {
  for (const database of openDatabases.splice(0)) {
    database.close()
  }
  for (const directory of tempDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

const unauthenticatedStatus = {
  authenticated: false,
  method: 'unauthenticated' as const,
  keyringAvailable: true,
  pat: { configured: false, storage: null },
  ghCli: { available: false, authenticated: false },
}

function setup() {
  const root = mkdtempSync(join(tmpdir(), 'archadia-adr-rpc-'))
  tempDirectories.push(root)
  mkdirSync(join(root, 'docs', 'adr'), { recursive: true })
  writeFileSync(join(root, 'docs', 'adr', '0001-test.md'), '# Test decision\n')

  const database = createInMemoryDatabase()
  openDatabases.push(database)
  const workspaceRepository = createWorkspaceRepository(database.db)
  workspaceRepository.create({
    id: 'workspace-1',
    localPath: root,
    name: 'archadia',
    owner: 'ynxnty',
    issueIntegrationEnabled: true,
    createdAt: '2026-12-18T00:00:00.000Z',
    lastOpenedAt: '2026-12-18T00:00:00.000Z',
  })
  const workspaceService = createWorkspaceService({ repository: workspaceRepository })
  const adrService = createAdrService({
    findWorkspace: (id) => workspaceService.get(id),
    settings: createAdrSettingsRepository(database.db),
    parseDocuments: async ({ documents }) =>
      documents.map(() => ({
        title: 'Test decision',
        status: 'accepted',
        date: '2026-12-18',
        format: 'nygard' as const,
        parsed: true,
        components: [],
        context: 'Context',
        decision: 'Decision',
        consequences: { positive: ['Works'], tradeoffs: [] },
        diagrams: [],
      })),
  })
  const router = createMainRouter({
    getVersion: () => '1.0.0',
    appearanceSettings: createAppearanceSettingsRepository(database.db),
    workspaceService,
    authService: {
      getStatus: async () => unauthenticatedStatus,
      setPat: async () => unauthenticatedStatus,
      removePat: async () => unauthenticatedStatus,
      getAccessToken: async () => null,
    },
    adrService,
    pickFolder: async () => null,
  })

  const { port1: serverPort, port2: clientPort } = new MessageChannel()
  const handler = createMainRpcHandler(router)
  handler.upgrade(serverPort)
  serverPort.start()
  const link = new RPCLink({ port: clientPort })
  const client = createORPCClient<AppRpcClient>(link)
  clientPort.start()

  return {
    client,
    close: () => {
      serverPort.close()
      clientPort.close()
      database.close()
    },
  }
}

describe('ADR RPC over MessagePort', () => {
  it('lists, opens, and overrides the ADR directory with typed errors', async () => {
    const test = setup()

    try {
      await expect(test.client.adr.directory({ id: 'workspace-1' })).resolves.toEqual({
        workspaceId: 'workspace-1',
        configuredDirectory: null,
        detectedDirectory: 'docs/adr',
        directory: 'docs/adr',
      })

      const list = await test.client.adr.list({ id: 'workspace-1' })
      expect(list.adrs).toEqual([
        expect.objectContaining({ id: 'ADR-0001', filePath: 'docs/adr/0001-test.md' }),
      ])

      const detail = await test.client.adr.detail({ id: 'workspace-1', adrId: 'ADR-0001' })
      expect(detail).toMatchObject({
        id: 'ADR-0001',
        context: 'Context',
        decision: 'Decision',
        consequences: { positive: ['Works'], tradeoffs: [] },
        content: '# Test decision\n',
      })

      const override = await test.client.adr.setDirectory({
        id: 'workspace-1',
        directory: 'custom/adr',
      })
      expect(override).toMatchObject({
        configuredDirectory: 'custom/adr',
        directory: 'custom/adr',
      })

      const invalid = await test.client.adr
        .setDirectory({ id: 'workspace-1', directory: '../outside' })
        .catch((caught: unknown) => caught)
      expect(invalid).toBeInstanceOf(ORPCError)
      expect(isDefinedError(invalid)).toBe(true)
      expect(invalid).toMatchObject({
        code: 'INVALID_ADR_DIRECTORY',
        data: { reason: 'outside-workspace' },
      })

      const missingAdr = await test.client.adr
        .detail({ id: 'workspace-1', adrId: 'ADR-0099' })
        .catch((caught: unknown) => caught)
      expect(missingAdr).toBeInstanceOf(ORPCError)
      expect(isDefinedError(missingAdr)).toBe(true)
      expect(missingAdr).toMatchObject({
        code: 'ADR_NOT_FOUND',
        data: { workspaceId: 'workspace-1', adrId: 'ADR-0099' },
      })

      await test.client.adr.setDirectory({ id: 'workspace-1', directory: null })
      const adrComponents = await test.client.componentLinks.adrComponents({
        id: 'workspace-1',
        adrId: 'ADR-0001',
      })
      expect(adrComponents).toEqual({
        workspaceId: 'workspace-1',
        adrId: 'ADR-0001',
        components: [],
        warnings: [],
      })

      const componentAdrs = await test.client.componentLinks.componentAdrs({
        id: 'workspace-1',
        componentId: 'orpc_bridge',
      })
      expect(componentAdrs).toEqual({
        workspaceId: 'workspace-1',
        componentId: 'orpc_bridge',
        adrs: [],
      })

      const missingLinkAdr = await test.client.componentLinks
        .adrComponents({ id: 'workspace-1', adrId: 'ADR-0099' })
        .catch((caught: unknown) => caught)
      expect(missingLinkAdr).toMatchObject({
        code: 'ADR_NOT_FOUND',
        data: { workspaceId: 'workspace-1', adrId: 'ADR-0099' },
      })
    } finally {
      test.close()
    }
  })
})
