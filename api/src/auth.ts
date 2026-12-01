import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import type { NextFunction, Response } from 'express'
import { one } from './db.js'
import { forbidden, unauthorized } from './http.js'
import type { AuthUser, AuthedRequest, Role } from './types.js'

const SECRET = process.env.JWT_SECRET || 'huellitas-development-secret-change-me'
const COOKIE_NAME = 'huellitas_token'
const MAX_AGE = 7 * 24 * 60 * 60 * 1000

const isProduction = process.env.NODE_ENV === 'production'

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET es obligatorio en producción (define la variable de entorno)')
}

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  // En producción (HTTPS) la cookie va Secure. COOKIE_SECURE permite forzarlo, útil para
  // probar la imagen por HTTP en local.
  secure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : isProduction,
  path: '/',
  maxAge: MAX_AGE,
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10)
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash)
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(COOKIE_NAME, token, cookieOptions)
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(COOKIE_NAME, { path: '/' })
}

export function signToken(userId: number): string {
  return jwt.sign({ sub: userId }, SECRET, { expiresIn: '7d' })
}

export function resolveUser(userId: number): AuthUser | undefined {
  const row = one<{
    id: number
    email: string
    role: Role
    status: 'active' | 'suspended'
    name: string
    avatar_url: string | null
    clinic_id: number | null
    shelter_id: number | null
    verified: number | null
  }>(
    `SELECT u.id, u.email, u.role, u.status,
            COALESCE(cp.name, c.name, s.name, 'Administrador') AS name,
            COALESCE(cp.avatar_url, ua.avatar_url) AS avatar_url,
            c.id AS clinic_id, s.id AS shelter_id,
            CASE WHEN c.id IS NULL AND s.id IS NULL THEN 1 ELSE COALESCE(c.verification_status, s.verification_status) = 'approved' END AS verified
     FROM users u
     LEFT JOIN client_profiles cp ON cp.user_id = u.id
     LEFT JOIN user_avatars ua ON ua.user_id = u.id
     LEFT JOIN clinics c ON c.user_id = u.id
     LEFT JOIN shelters s ON s.user_id = u.id
     WHERE u.id = ?`,
    userId,
  )
  if (!row) return undefined
  return {
    id: row.id,
    email: row.email,
    role: row.role,
    status: row.status,
    name: row.name,
    avatarUrl: row.avatar_url ?? null,
    clinicId: row.clinic_id ?? undefined,
    shelterId: row.shelter_id ?? undefined,
    verified: Boolean(row.verified),
  }
}

export function loadAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const token = req.cookies?.[COOKIE_NAME] as string | undefined
  if (!token) {
    next()
    return
  }
  try {
    const payload = jwt.verify(token, SECRET) as jwt.JwtPayload
    if (typeof payload.sub === 'number') {
      req.user = resolveUser(payload.sub)
    } else if (typeof payload.sub === 'string') {
      req.user = resolveUser(Number(payload.sub))
    }
  } catch {
    // Invalid or expired cookie: treat as anonymous.
  }
  next()
}

export function requireAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  if (!req.user) return next(unauthorized())
  if (req.user.status === 'suspended') return next(forbidden('Tu cuenta está suspendida'))
  next()
}

export function requireRole(...roles: Role[]) {
  return (req: AuthedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) return next(unauthorized())
    if (req.user.status === 'suspended') return next(forbidden('Tu cuenta está suspendida'))
    if (!roles.includes(req.user.role)) return next(forbidden())
    next()
  }
}

export function requireVerifiedClinic(req: AuthedRequest, _res: Response, next: NextFunction): void {
  if (!req.user?.clinicId) return next(forbidden('No tienes una clínica registrada'))
  if (!req.user.verified) return next(forbidden('Tu clínica aún no ha sido verificada'))
  next()
}

export function requireVerifiedShelter(req: AuthedRequest, _res: Response, next: NextFunction): void {
  if (!req.user?.shelterId) return next(forbidden('No tienes un refugio registrado'))
  if (!req.user.verified) return next(forbidden('Tu refugio aún no ha sido verificado'))
  next()
}

export function currentUserId(req: AuthedRequest): number {
  if (!req.user) throw unauthorized()
  return req.user.id
}
