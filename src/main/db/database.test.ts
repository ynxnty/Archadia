import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { afterEach, describe, expect, it } from 'vitest'
import { createInMemoryDatabase, databaseFilePath, openAppDatabase, supportsFts5 } from './database'
import { appMetadata } from './schema'

const tempDirectories: string[] = []

function createTempDirectory(): string {
  const directory = mkdtempSync(join(tmpdir(), 'archadia-db-'))
  tempDirectories.push(directory)
  return directory
}

afterEach(() => {
  for (const directory of tempDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

describe('SQLite database', () => {
  it('creates an in-memory database with migrations already applied', () => {
    const connection = createInMemoryDatabase()

    try {
      connection.db.insert(appMetadata).values({ key: 'schema', value: 'ready' }).run()
      const rows = connection.db
        .select()
        .from(appMetadata)
        .where(eq(appMetadata.key, 'schema'))
        .all()

      expect(rows).toEqual([{ key: 'schema', value: 'ready' }])

      const migrations = connection.sqlite
        .prepare('SELECT count(*) AS count FROM __drizzle_migrations')
        .get() as { count: number }
      expect(migrations.count).toBe(6)
    } finally {
      connection.close()
    }
  })

  it('enables WAL mode for the file-backed userData database', () => {
    const userDataPath = createTempDirectory()
    const connection = openAppDatabase(userDataPath)

    try {
      expect(databaseFilePath(userDataPath)).toBe(join(userDataPath, 'archadia.db'))

      const journalMode = connection.sqlite.pragma('journal_mode', { simple: true })
      expect(journalMode).toBe('wal')
    } finally {
      connection.close()
    }
  })

  it('keeps data and does not re-apply migrations when reopened', () => {
    const userDataPath = createTempDirectory()

    const first = openAppDatabase(userDataPath)
    first.db.insert(appMetadata).values({ key: 'workspace-count', value: '3' }).run()
    first.close()

    const second = openAppDatabase(userDataPath)
    try {
      const rows = second.db.select().from(appMetadata).all()
      expect(rows).toEqual([{ key: 'workspace-count', value: '3' }])

      const migrations = second.sqlite
        .prepare('SELECT count(*) AS count FROM __drizzle_migrations')
        .get() as { count: number }
      expect(migrations.count).toBe(6)
    } finally {
      second.close()
    }
  })

  it('has FTS5 available and can query an FTS5 virtual table', () => {
    const connection = createInMemoryDatabase()

    try {
      expect(supportsFts5(connection.sqlite)).toBe(true)
      connection.sqlite.exec('CREATE VIRTUAL TABLE search_probe USING fts5(body)')
      connection.sqlite.prepare('INSERT INTO search_probe (body) VALUES (?)').run('local cockpit')
      const match = connection.sqlite
        .prepare('SELECT body FROM search_probe WHERE search_probe MATCH ?')
        .get('cockpit') as { body: string } | undefined

      expect(match).toEqual({ body: 'local cockpit' })
    } finally {
      connection.close()
    }
  })
})
