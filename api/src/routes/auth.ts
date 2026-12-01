import { Router } from 'express'
import { z } from 'zod'
import {
  clearAuthCookie, hashPassword, requireAuth, resolveUser, setAuthCookie, signToken, verifyPassword,
} from '../auth.js'
import { one, run, stringifyJson } from '../db.js'
import { HttpError, asyncHandler, forbidden } from '../http.js'
import type { AuthedRequest } from '../types.js'
import { parseList } from '../utils.js'
import { body } from '../validate.js'

export const authRouter = Router()

const registerSchema = z.object({
  role: z.enum(['client', 'clinic', 'shelter']),
  email: z.string().trim().toLowerCase().email('Correo electrónico inválido'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
  name: z.string().trim().min(2, 'El nombre es obligatorio'),
  phone: z.string().trim().optional(),
  description: z.string().trim().optional(),
  address: z.string().trim().optional(),
  city: z.string().trim().optional(),
  state: z.string().trim().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  documents: z.array(z.string()).optional(),
})

const avatarSchema = z.object({
  avatarUrl: z.string().max(3_000_000).refine(
    (value) => value === '' || /^(data:image\/(png|jpe?g|webp|gif|svg\+xml)(;base64)?,|https?:\/\/)/i.test(value),
    'Formato de imagen inválido',
  ),
})

function saveAvatar(userId: number, avatarUrl: string): void {
  run(
    `INSERT INTO user_avatars (user_id, avatar_url) VALUES (?, ?)
     ON CONFLICT(user_id) DO UPDATE SET avatar_url = excluded.avatar_url`,
    userId, avatarUrl,
  )
  run('UPDATE client_profiles SET avatar_url = ? WHERE user_id = ?', avatarUrl || null, userId)
}

authRouter.post(
  '/register',
  asyncHandler((req, res) => {
    const data = body(registerSchema, req)
    const existing = one('SELECT id FROM users WHERE email = ?', data.email)
    if (existing) throw new HttpError(409, 'Ya existe una cuenta con ese correo electrónico')

    const result = run(
      'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
      data.email,
      hashPassword(data.password),
      data.role,
    )
    const userId = Number(result.lastInsertRowid)

    if (data.role === 'client') {
      run('INSERT INTO client_profiles (user_id, name, phone, city) VALUES (?, ?, ?, ?)',
        userId, data.name, data.phone ?? null, data.city ?? null)
    } else {
      const columns = `user_id, name, description, phone, email, address, city, state, latitude, longitude, documents`
      const values = `?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?`
      const params = [
        userId, data.name, data.description ?? null, data.phone ?? null, data.email,
        data.address ?? null, data.city ?? null, data.state ?? null,
        data.latitude ?? null, data.longitude ?? null, stringifyJson(data.documents ?? []),
      ]
      if (data.role === 'clinic') {
        run(`INSERT INTO clinics (${columns}) VALUES (${values})`, ...params)
      } else {
        run(`INSERT INTO shelters (${columns}) VALUES (${values})`, ...params)
      }
    }

    setAuthCookie(res, signToken(userId))
    res.status(201).json({ user: resolveUser(userId) })
  }),
)

authRouter.post(
  '/login',
  asyncHandler((req, res) => {
    const data = body(z.object({
      email: z.string().trim().toLowerCase().email('Correo electrónico inválido'),
      password: z.string().min(1, 'Ingresa tu contraseña'),
    }), req)
    const row = one<{ id: number; password_hash: string; status: string }>(
      'SELECT id, password_hash, status FROM users WHERE email = ?', data.email,
    )
    if (!row || !verifyPassword(data.password, row.password_hash)) {
      throw new HttpError(401, 'Correo electrónico o contraseña incorrectos')
    }
    if (row.status === 'suspended') throw new HttpError(403, 'Tu cuenta está suspendida')
    setAuthCookie(res, signToken(row.id))
    res.json({ user: resolveUser(row.id) })
  }),
)

authRouter.post('/logout', (_req, res) => {
  clearAuthCookie(res)
  res.json({ ok: true })
})

authRouter.get(
  '/me',
  requireAuth,
  asyncHandler((req: AuthedRequest, res) => {
    const user = req.user!
    let profile: Record<string, unknown> | undefined
    if (user.role === 'client') {
      const row = one('SELECT * FROM client_profiles WHERE user_id = ?', user.id)
      profile = row ? { ...row } : undefined
    } else if (user.role === 'clinic' && user.clinicId) {
      const row = one('SELECT * FROM clinics WHERE id = ?', user.clinicId)
      profile = row ? { ...row, photos: parseList(row.photos), documents: parseList(row.documents) } : undefined
    } else if (user.role === 'shelter' && user.shelterId) {
      const row = one('SELECT * FROM shelters WHERE id = ?', user.shelterId)
      profile = row ? { ...row, photos: parseList(row.photos), documents: parseList(row.documents) } : undefined
    }
    res.json({ user, profile })
  }),
)

const clientProfileSchema = z.object({
  name: z.string().trim().min(2).optional(),
  phone: z.string().trim().nullable().optional(),
  address: z.string().trim().nullable().optional(),
  city: z.string().trim().nullable().optional(),
  avatar_url: z.string().trim().nullable().optional(),
  about: z.string().trim().nullable().optional(),
})

const orgProfileSchema = z.object({
  name: z.string().trim().min(2).optional(),
  description: z.string().trim().nullable().optional(),
  phone: z.string().trim().nullable().optional(),
  email: z.string().trim().email().nullable().optional(),
  address: z.string().trim().nullable().optional(),
  city: z.string().trim().nullable().optional(),
  state: z.string().trim().nullable().optional(),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  photos: z.array(z.string()).optional(),
  documents: z.array(z.string()).optional(),
})

authRouter.patch(
  '/me',
  requireAuth,
  asyncHandler((req: AuthedRequest, res) => {
    const user = req.user!
    if (user.role === 'client') {
      const data = body(clientProfileSchema, req)
      const fields = Object.entries(data).filter(([, value]) => value !== undefined)
      if (fields.length) {
        const set = fields.map(([key]) => `${key} = ?`).join(', ')
        run(`UPDATE client_profiles SET ${set} WHERE user_id = ?`, ...fields.map(([, value]) => value ?? null), user.id)
      }
      if (data.avatar_url !== undefined) saveAvatar(user.id, data.avatar_url ?? '')
    } else if (user.role === 'clinic' || user.role === 'shelter') {
      const data = body(orgProfileSchema, req)
      const table = user.role === 'clinic' ? 'clinics' : 'shelters'
      const id = user.role === 'clinic' ? user.clinicId : user.shelterId
      if (!id) throw forbidden('No tienes un perfil registrado')
      const fields = Object.entries(data)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => [key, key === 'photos' || key === 'documents' ? stringifyJson(value) : (value ?? null)] as const)
      if (fields.length) {
        const set = fields.map(([key]) => `${key} = ?`).join(', ')
        run(`UPDATE ${table} SET ${set} WHERE id = ?`, ...fields.map(([, value]) => value), id)
      }
    } else {
      throw forbidden('Los perfiles de administrador no se editan desde esta ruta')
    }
    res.json({ user: resolveUser(user.id) })
  }),
)

authRouter.patch(
  '/avatar',
  requireAuth,
  asyncHandler((req: AuthedRequest, res) => {
    const user = req.user!
    const { avatarUrl } = body(avatarSchema, req)
    saveAvatar(user.id, avatarUrl)
    res.json({ user: resolveUser(user.id) })
  }),
)
