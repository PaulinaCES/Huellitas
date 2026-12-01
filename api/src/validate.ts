import type { Request } from 'express'
import type { z } from 'zod'
import { HttpError } from './http.js'

export function body<S extends z.ZodType>(schema: S, req: Request): z.infer<S> {
  const result = schema.safeParse(req.body ?? {})
  if (!result.success) {
    const message = result.error.issues.map((issue) => issue.message).join('; ')
    throw new HttpError(400, message || 'Datos inválidos')
  }
  return result.data
}

export function queryInt(value: unknown, fallback?: number): number | undefined {
  if (value === undefined || value === '') return fallback
  const parsed = Number(value)
  if (!Number.isInteger(parsed)) throw new HttpError(400, 'Parámetro numérico inválido')
  return parsed
}

export function queryString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback
}
