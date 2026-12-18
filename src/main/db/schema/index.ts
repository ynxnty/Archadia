import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core'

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

export const githubSyncResources = sqliteTable(
  'github_sync_resources',
  {
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    resource: text('resource').notNull(),
    etag: text('etag'),
    syncedAt: text('synced_at'),
  },
  (table) => [primaryKey({ columns: [table.workspaceId, table.resource] })],
)

export const githubSyncStates = sqliteTable('github_sync_states', {
  workspaceId: text('workspace_id')
    .primaryKey()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  lastStatus: text('last_status').notNull(),
  lastAttemptAt: text('last_attempt_at').notNull(),
  lastSyncedAt: text('last_synced_at'),
})

export const githubIssues = sqliteTable(
  'github_issues',
  {
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    number: integer('number').notNull(),
    title: text('title').notNull(),
    state: text('state').notNull(),
    body: text('body').notNull(),
    labels: text('labels', { mode: 'json' }).$type<string[]>().notNull(),
    authorLogin: text('author_login').notNull(),
    htmlUrl: text('html_url').notNull(),
    closedAt: text('closed_at'),
    updatedAt: text('updated_at'),
  },
  (table) => [primaryKey({ columns: [table.workspaceId, table.number] })],
)

export const githubPullRequests = sqliteTable(
  'github_pull_requests',
  {
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    number: integer('number').notNull(),
    title: text('title').notNull(),
    state: text('state').notNull(),
    body: text('body').notNull(),
    authorLogin: text('author_login').notNull(),
    headRef: text('head_ref').notNull(),
    baseRef: text('base_ref').notNull(),
    additions: integer('additions').notNull(),
    deletions: integer('deletions').notNull(),
    changedFiles: integer('changed_files').notNull(),
    htmlUrl: text('html_url').notNull(),
    closedAt: text('closed_at'),
    mergedAt: text('merged_at'),
    updatedAt: text('updated_at'),
  },
  (table) => [primaryKey({ columns: [table.workspaceId, table.number] })],
)
