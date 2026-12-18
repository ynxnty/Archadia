import type { Workspace } from '@shared-contracts/domain'
import { asc, desc, eq } from 'drizzle-orm'
import type { ArchadiaDatabase } from '../database'
import { workspaces } from '../schema'

type WorkspaceRow = typeof workspaces.$inferSelect

export interface WorkspaceRepository {
  list: () => Workspace[]
  findById: (id: string) => Workspace | undefined
  findByLocalPath: (localPath: string) => Workspace | undefined
  create: (workspace: Workspace) => Workspace
  updateLastOpenedAt: (id: string, lastOpenedAt: string) => Workspace | undefined
  remove: (id: string) => boolean
}

function toWorkspace(row: WorkspaceRow): Workspace {
  return {
    id: row.id,
    localPath: row.localPath,
    name: row.name,
    owner: row.owner,
    issueIntegrationEnabled: row.issueIntegrationEnabled,
    createdAt: row.createdAt,
    lastOpenedAt: row.lastOpenedAt,
  }
}

export function createWorkspaceRepository(db: ArchadiaDatabase): WorkspaceRepository {
  return {
    list: () =>
      db
        .select()
        .from(workspaces)
        .orderBy(desc(workspaces.lastOpenedAt), asc(workspaces.name))
        .all()
        .map(toWorkspace),
    findById: (id) => {
      const row = db.select().from(workspaces).where(eq(workspaces.id, id)).get()
      return row ? toWorkspace(row) : undefined
    },
    findByLocalPath: (localPath) => {
      const row = db.select().from(workspaces).where(eq(workspaces.localPath, localPath)).get()
      return row ? toWorkspace(row) : undefined
    },
    create: (workspace) => {
      const row = db
        .insert(workspaces)
        .values({
          id: workspace.id,
          localPath: workspace.localPath,
          name: workspace.name,
          owner: workspace.owner,
          issueIntegrationEnabled: workspace.issueIntegrationEnabled,
          createdAt: workspace.createdAt,
          lastOpenedAt: workspace.lastOpenedAt,
        })
        .returning()
        .get()

      return toWorkspace(row)
    },
    updateLastOpenedAt: (id, lastOpenedAt) => {
      const row = db
        .update(workspaces)
        .set({ lastOpenedAt })
        .where(eq(workspaces.id, id))
        .returning()
        .get()
      return row ? toWorkspace(row) : undefined
    },
    remove: (id) => {
      const result = db.delete(workspaces).where(eq(workspaces.id, id)).run()
      return result.changes > 0
    },
  }
}
