import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))
const dataDir = join(currentDir, '..', 'data')
mkdirSync(dataDir, { recursive: true })

export const db = new DatabaseSync(join(dataDir, 'huellitas.db'))

db.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;
  PRAGMA busy_timeout = 5000;
`)

const schema = readFileSync(join(currentDir, 'schema.sql'), 'utf8')
db.exec(schema)

export type Row = Record<string, unknown>

export function all<T extends Row = Row>(sql: string, ...params: unknown[]): T[] {
  return db.prepare(sql).all(...(params as unknown as SQLInputValue[])) as T[]
}

export function one<T extends Row = Row>(sql: string, ...params: unknown[]): T | undefined {
  return db.prepare(sql).get(...(params as unknown as SQLInputValue[])) as T | undefined
}

export function run(sql: string, ...params: unknown[]): { changes: number; lastInsertRowid: number } {
  const result = db.prepare(sql).run(...(params as unknown as SQLInputValue[]))
  return {
    changes: Number(result.changes),
    lastInsertRowid: Number(result.lastInsertRowid),
  }
}

export function transaction<T>(fn: () => T): T {
  db.exec('BEGIN')
  try {
    const result = fn()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function now(): string {
  return new Date().toISOString().slice(0, 19).replace('T', ' ')
}

export function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string' || !value) return fallback
  try {
    return JSON.parse(value) as T
  } catch {
    return fallback
  }
}

export function stringifyJson(value: unknown): string {
  return JSON.stringify(value ?? [])
}
