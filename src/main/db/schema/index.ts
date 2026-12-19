import type { GraphLayoutComputation } from '@shared-contracts/domain'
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

export const aelSpecStates = sqliteTable('ael_spec_states', {
  workspaceId: text('workspace_id')
    .primaryKey()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  status: text('status').notNull(),
  aelVersion: text('ael_version'),
  supportedVersion: text('supported_version').notNull(),
  errorCode: text('error_code'),
  errorMessage: text('error_message'),
  loadedAt: text('loaded_at').notNull(),
})

export const aelSpecComponents = sqliteTable(
  'ael_spec_components',
  {
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    id: text('id').notNull(),
    title: text('title').notNull(),
    statement: text('statement').notNull(),
    description: text('description'),
    parent: text('parent'),
    external: integer('external', { mode: 'boolean' }).notNull(),
    runtime: text('runtime'),
    visibility: text('visibility'),
    forbids: text('forbids', { mode: 'json' }).$type<string[]>().notNull(),
  },
  (table) => [primaryKey({ columns: [table.workspaceId, table.id] })],
)

export const aelSpecBindings = sqliteTable(
  'ael_spec_bindings',
  {
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    componentId: text('component_id').notNull(),
    owns: text('owns', { mode: 'json' }).$type<string[]>().notNull(),
    packages: text('packages', { mode: 'json' }).$type<string[]>().notNull(),
    ownPurposes: text('own_purposes', { mode: 'json' }).$type<Record<string, string>>().notNull(),
  },
  (table) => [primaryKey({ columns: [table.workspaceId, table.componentId] })],
)

export const aelSpecUses = sqliteTable(
  'ael_spec_uses',
  {
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    sourceComponentId: text('source_component_id').notNull(),
    ordinal: integer('ordinal').notNull(),
    targetComponentId: text('target_component_id').notNull(),
    purpose: text('purpose'),
    via: text('via', { mode: 'json' }).$type<string[]>().notNull(),
  },
  (table) => [primaryKey({ columns: [table.workspaceId, table.sourceComponentId, table.ordinal] })],
)

export const aelSpecInvariants = sqliteTable(
  'ael_spec_invariants',
  {
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    id: text('id').notNull(),
    title: text('title').notNull(),
    statement: text('statement').notNull(),
    category: text('category'),
    scope: text('scope', { mode: 'json' }).$type<string[]>().notNull(),
  },
  (table) => [primaryKey({ columns: [table.workspaceId, table.id] })],
)

export const aelSpecFlows = sqliteTable(
  'ael_spec_flows',
  {
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    id: text('id').notNull(),
    title: text('title').notNull(),
    statement: text('statement').notNull(),
    description: text('description'),
    mode: text('mode').notNull(),
    trigger: text('trigger', { mode: 'json' }).$type<{ kind: string; id: string } | null>(),
    steps: text('steps', { mode: 'json' })
      .$type<{ target: { kind: string; id: string }; action: string | null }[]>()
      .notNull(),
    preserves: text('preserves', { mode: 'json' }).$type<string[]>().notNull(),
  },
  (table) => [primaryKey({ columns: [table.workspaceId, table.id] })],
)

export const aelStatusStates = sqliteTable('ael_status_states', {
  workspaceId: text('workspace_id')
    .primaryKey()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  status: text('status').notNull(),
  violationCount: integer('violation_count').notNull(),
  aelVersion: text('ael_version'),
  supportedVersion: text('supported_version').notNull(),
  errorCode: text('error_code'),
  errorMessage: text('error_message'),
  checkedAt: text('checked_at').notNull(),
})

export const graphLayoutCache = sqliteTable('graph_layout_cache', {
  inputHash: text('input_hash').primaryKey(),
  mode: text('mode').notNull(),
  result: text('result', { mode: 'json' }).$type<GraphLayoutComputation>().notNull(),
  createdAt: text('created_at').notNull(),
})
