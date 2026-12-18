import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const appMetadata = sqliteTable('app_metadata', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
})

export const workspaces = sqliteTable('workspaces', {
  id: text('id').primaryKey(),
  localPath: text('local_path').notNull().unique(),
  name: text('name').notNull(),
  owner: text('owner'),
  issueIntegrationEnabled: integer('issue_integration_enabled', { mode: 'boolean' }).notNull(),
  createdAt: text('created_at').notNull(),
  lastOpenedAt: text('last_opened_at').notNull(),
})

export const workspaceSettings = sqliteTable('workspace_settings', {
  workspaceId: text('workspace_id')
    .primaryKey()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  adrDirectory: text('adr_directory'),
})
