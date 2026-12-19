import { sql } from 'drizzle-orm'
import type { ArchadiaDatabase } from '../database'
import { appMetadata } from '../schema'

export interface NodePosition {
  componentId: string
  x: number
  y: number
}

interface StoredNodePosition {
  componentId: string
  x: number
  y: number
  updatedAt: string
}

export interface NodePositionRepository {
  list: (workspaceId: string, mode: string) => NodePosition[]
  set: (
    workspaceId: string,
    mode: string,
    componentId: string,
    x: number,
    y: number,
    updatedAt: string,
  ) => void
  clear: (workspaceId: string, mode: string) => void
  clearWorkspace: (workspaceId: string) => void
}

const KEY_PREFIX = 'node-position:'

function encodePart(value: string): string {
  return encodeURIComponent(value)
}

function contextPrefix(workspaceId: string, mode: string): string {
  return `${KEY_PREFIX}${encodePart(workspaceId)}:${encodePart(mode)}:`
}

function workspacePrefix(workspaceId: string): string {
  return `${KEY_PREFIX}${encodePart(workspaceId)}:`
}

function keyFor(workspaceId: string, mode: string, componentId: string): string {
  return `${contextPrefix(workspaceId, mode)}${encodePart(componentId)}`
}

function parseStored(value: string): StoredNodePosition | null {
  try {
    const parsed = JSON.parse(value) as Partial<StoredNodePosition>
    if (
      typeof parsed.componentId === 'string' &&
      typeof parsed.x === 'number' &&
      Number.isFinite(parsed.x) &&
      typeof parsed.y === 'number' &&
      Number.isFinite(parsed.y)
    ) {
      return {
        componentId: parsed.componentId,
        x: parsed.x,
        y: parsed.y,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
      }
    }
  } catch {
    // Ignore malformed metadata rows.
  }
  return null
}

export function createNodePositionRepository(db: ArchadiaDatabase): NodePositionRepository {
  return {
    list: (workspaceId, mode) => {
      const prefix = contextPrefix(workspaceId, mode)
      const rows = db
        .select({ value: appMetadata.value })
        .from(appMetadata)
        .where(sql`substr(${appMetadata.key}, 1, ${prefix.length}) = ${prefix}`)
        .all()
      const positions: NodePosition[] = []
      for (const row of rows) {
        const parsed = parseStored(row.value)
        if (parsed) {
          positions.push({ componentId: parsed.componentId, x: parsed.x, y: parsed.y })
        }
      }
      return positions
    },
    set: (workspaceId, mode, componentId, x, y, updatedAt) => {
      const value = JSON.stringify({ componentId, x, y, updatedAt })
      db.insert(appMetadata)
        .values({ key: keyFor(workspaceId, mode, componentId), value })
        .onConflictDoUpdate({ target: appMetadata.key, set: { value } })
        .run()
    },
    clear: (workspaceId, mode) => {
      const prefix = contextPrefix(workspaceId, mode)
      db.delete(appMetadata)
        .where(sql`substr(${appMetadata.key}, 1, ${prefix.length}) = ${prefix}`)
        .run()
    },
    clearWorkspace: (workspaceId) => {
      const prefix = workspacePrefix(workspaceId)
      db.delete(appMetadata)
        .where(sql`substr(${appMetadata.key}, 1, ${prefix.length}) = ${prefix}`)
        .run()
    },
  }
}
