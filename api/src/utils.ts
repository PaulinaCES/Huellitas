import { randomBytes } from 'node:crypto'
import { all, one, parseJson, run } from './db.js'

export function notify(
  userId: number,
  title: string,
  message: string,
  type = 'info',
  link?: string,
): void {
  run(
    'INSERT INTO notifications (user_id, title, message, type, link) VALUES (?, ?, ?, ?, ?)',
    userId,
    title,
    message,
    type,
    link ?? null,
  )
}

export function notifyMany(
  userIds: number[],
  title: string,
  message: string,
  type = 'info',
  link?: string,
): void {
  for (const id of new Set(userIds)) notify(id, title, message, type, link)
}

export function logActivity(
  adminId: number,
  action: string,
  targetType: string,
  targetId: number | null,
  details?: string,
): void {
  run(
    'INSERT INTO admin_logs (admin_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
    adminId,
    action,
    targetType,
    targetId,
    details ?? null,
  )
}

export function reference(prefix: string): string {
  return `${prefix}-${randomBytes(4).toString('hex').toUpperCase()}`
}

export function parseList(value: unknown): string[] {
  return parseJson<string[]>(value, [])
}

export function serializeClinic(row: Record<string, unknown>): Record<string, unknown> {
  return { ...row, photos: parseList(row.photos), documents: parseList(row.documents) }
}

export function serializeShelter(row: Record<string, unknown>): Record<string, unknown> {
  return { ...row, photos: parseList(row.photos), documents: parseList(row.documents) }
}

const animalRowsWithExtras = `
  SELECT a.*, s.name AS shelter_name, s.city AS shelter_city,
         (SELECT COUNT(*) FROM adoption_applications aa WHERE aa.animal_id = a.id) AS application_count
  FROM animals a JOIN shelters s ON s.id = a.shelter_id
`

export function getAnimal(id: number): Record<string, unknown> | undefined {
  const row = one(animalRowsWithExtras + ' WHERE a.id = ?', id)
  if (!row) return undefined
  return {
    ...row,
    photos: parseList(row.photos),
    vaccines: parseList(row.vaccines),
    treatments: parseList(row.treatments),
  }
}

export function listAnimals(where = '', params: unknown[] = []): Record<string, unknown>[] {
  return all(animalRowsWithExtras + where, ...params).map((row) => ({
    ...row,
    photos: parseList(row.photos),
    vaccines: parseList(row.vaccines),
    treatments: parseList(row.treatments),
  }))
}

export function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
