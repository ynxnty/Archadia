import { join } from 'node:path'
import Database from 'better-sqlite3'
import { type BetterSQLite3Database, drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import * as schema from './schema'

export type ArchadiaDatabase = BetterSQLite3Database<typeof schema>

export interface DatabaseConnection {
  readonly db: ArchadiaDatabase
  readonly sqlite: Database.Database
  close: () => void
}

export interface OpenDatabaseOptions {
  migrationsFolder?: string
}

const DATABASE_FILENAME = 'archadia.db'

function resolveDefaultMigrationsFolder(): string {
  return join(import.meta.dirname, 'migrations')
}

export function databaseFilePath(userDataPath: string): string {
  return join(userDataPath, DATABASE_FILENAME)
}

function openSqlite(filePath: string): Database.Database {
  const sqlite = new Database(filePath)
  sqlite.pragma('journal_mode = WAL')
  sqlite.pragma('foreign_keys = ON')
  sqlite.pragma('busy_timeout = 5000')
  return sqlite
}

export function supportsFts5(sqlite: Database.Database): boolean {
  const row = sqlite
    .prepare("SELECT sqlite_compileoption_used('ENABLE_FTS5') AS enabled")
    .get() as { enabled: number }
  return row.enabled === 1
}

function assertFts5Available(sqlite: Database.Database): void {
  if (!supportsFts5(sqlite)) {
    throw new Error('SQLite build does not include FTS5 support')
  }
}

export function openDatabase(
  filePath: string,
  options: OpenDatabaseOptions = {},
): DatabaseConnection {
  const sqlite = openSqlite(filePath)

  try {
    assertFts5Available(sqlite)
    const db = drizzle(sqlite, { schema })
    migrate(db, { migrationsFolder: options.migrationsFolder ?? resolveDefaultMigrationsFolder() })

    return {
      db,
      sqlite,
      close: () => {
        if (sqlite.open) {
          sqlite.close()
        }
      },
    }
  } catch (error) {
    sqlite.close()
    throw error
  }
}

export function openAppDatabase(
  userDataPath: string,
  options: OpenDatabaseOptions = {},
): DatabaseConnection {
  return openDatabase(databaseFilePath(userDataPath), options)
}

export function createInMemoryDatabase(options: OpenDatabaseOptions = {}): DatabaseConnection {
  return openDatabase(':memory:', options)
}
