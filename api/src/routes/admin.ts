import { Router } from 'express'
import { z } from 'zod'
import { requireRole } from '../auth.js'
import { all, one, run, transaction } from '../db.js'
import { HttpError, asyncHandler, notFound } from '../http.js'
import type { AuthedRequest } from '../types.js'
import { logActivity, notify, parseList } from '../utils.js'
import { body, queryInt, queryString } from '../validate.js'

export const adminRouter = Router()
adminRouter.use(requireRole('admin'))

adminRouter.get(
  '/stats',
  asyncHandler((_req, res) => {
    const value = (sql: string): number => Number(one(sql)?.total ?? 0)
    res.json({
      users: value('SELECT COUNT(*) AS total FROM users'),
      clients: value("SELECT COUNT(*) AS total FROM users WHERE role = 'client'"),
      clinics: value("SELECT COUNT(*) AS total FROM clinics WHERE verification_status = 'approved'"),
      shelters: value("SELECT COUNT(*) AS total FROM shelters WHERE verification_status = 'approved'"),
      pendingClinics: value("SELECT COUNT(*) AS total FROM clinics WHERE verification_status = 'pending'"),
      pendingShelters: value("SELECT COUNT(*) AS total FROM shelters WHERE verification_status = 'pending'"),
      appointments: value('SELECT COUNT(*) AS total FROM appointments'),
      completedAppointments: value("SELECT COUNT(*) AS total FROM appointments WHERE status = 'completed'"),
      animals: value('SELECT COUNT(*) AS total FROM animals'),
      adoptions: value('SELECT COUNT(*) AS total FROM adoptions'),
      lostPets: value("SELECT COUNT(*) AS total FROM lost_pets WHERE status = 'lost'"),
      revenue: Number(one("SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE status = 'succeeded'")?.total ?? 0),
      refunds: Number(one("SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE status = 'refunded'")?.total ?? 0),
    })
  }),
)

adminRouter.get(
  '/users',
  asyncHandler((req, res) => {
    const role = queryString(req.query.role)
    const search = queryString(req.query.search)
    const where: string[] = []
    const params: unknown[] = []
    if (role && ['client', 'clinic', 'shelter', 'admin'].includes(role)) {
      where.push('u.role = ?')
      params.push(role)
    }
    if (search) {
      where.push('(u.email LIKE ? OR cp.name LIKE ? OR c.name LIKE ? OR s.name LIKE ?)')
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`)
    }
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : ''
    res.json(all(
      `SELECT u.id, u.email, u.role, u.status, u.created_at,
              COALESCE(cp.name, c.name, s.name, 'Administrador') AS name,
              c.id AS clinic_id, c.verification_status AS clinic_status,
              s.id AS shelter_id, s.verification_status AS shelter_status
       FROM users u
       LEFT JOIN client_profiles cp ON cp.user_id = u.id
       LEFT JOIN clinics c ON c.user_id = u.id
       LEFT JOIN shelters s ON s.user_id = u.id
       ${clause} ORDER BY u.created_at DESC`,
      ...params,
    ))
  }),
)

adminRouter.patch(
  '/users/:id/status',
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    const data = body(z.object({ status: z.enum(['active', 'suspended']) }), req)
    if (id === undefined) throw notFound('Usuario no encontrado')
    const target = one<{ id: number; role: string; email: string }>('SELECT id, role, email FROM users WHERE id = ?', id)
    if (!target) throw notFound('Usuario no encontrado')
    if (target.role === 'admin') throw new HttpError(403, 'No se puede suspender a otro administrador')
    run('UPDATE users SET status = ? WHERE id = ?', data.status, id)
    logActivity(req.user!.id, data.status === 'suspended' ? 'Suspensión de cuenta' : 'Reactivación de cuenta', 'user', id, target.email)
    notify(id, data.status === 'suspended' ? 'Cuenta suspendida' : 'Cuenta reactivada',
      data.status === 'suspended'
        ? 'Tu cuenta fue suspendida. Contacta a soporte para más información.'
        : 'Tu cuenta fue reactivada. ¡Bienvenido de nuevo!',
      data.status === 'suspended' ? 'warning' : 'success')
    res.json({ ok: true })
  }),
)

adminRouter.get(
  '/registrations',
  asyncHandler((req, res) => {
    const status = queryString(req.query.status, 'pending')
    const clinics = all(
      `SELECT c.id, c.name, c.city, c.state, c.email, c.phone, c.documents, c.verification_status,
              c.verification_note, c.created_at, u.email AS account_email, u.status AS account_status
       FROM clinics c JOIN users u ON u.id = c.user_id WHERE c.verification_status = ?
       ORDER BY c.created_at DESC`, status,
    ).map((row) => ({ ...row, type: 'clinic', documents: parseList(row.documents) }))
    const shelters = all(
      `SELECT s.id, s.name, s.city, s.state, s.email, s.phone, s.documents, s.verification_status,
              s.verification_note, s.created_at, u.email AS account_email, u.status AS account_status
       FROM shelters s JOIN users u ON u.id = s.user_id WHERE s.verification_status = ?
       ORDER BY s.created_at DESC`, status,
    ).map((row) => ({ ...row, type: 'shelter', documents: parseList(row.documents) }))
    const registrations = [...clinics, ...shelters] as unknown as Array<Record<string, unknown> & { created_at: string }>
    res.json(registrations.sort((a, b) => b.created_at.localeCompare(a.created_at)))
  }),
)

adminRouter.get(
  '/registrations/:type/:id',
  asyncHandler((req, res) => {
    const type = req.params.type
    const id = queryInt(req.params.id)
    if (!['clinic', 'shelter'].includes(type) || id === undefined) throw notFound()
    const table = type === 'clinic' ? 'clinics' : 'shelters'
    const row = one(
      `SELECT t.*, u.email AS account_email, u.created_at AS account_created_at
       FROM ${table} t JOIN users u ON u.id = t.user_id WHERE t.id = ?`, id,
    )
    if (!row) throw notFound('Solicitud no encontrada')
    res.json({ ...row, type, documents: parseList(row.documents) })
  }),
)

adminRouter.post(
  '/registrations/:type/:id/decision',
  asyncHandler((req: AuthedRequest, res) => {
    const type = req.params.type
    const id = queryInt(req.params.id)
    if (!['clinic', 'shelter'].includes(type) || id === undefined) throw notFound()
    const data = body(z.object({
      decision: z.enum(['approved', 'rejected']),
      note: z.string().trim().optional().nullable(),
    }), req)
    const table = type === 'clinic' ? 'clinics' : 'shelters'
    const row = one(`SELECT id, user_id, name, verification_status FROM ${table} WHERE id = ?`, id)
    if (!row) throw notFound('Solicitud no encontrada')
    transaction(() => {
      run(`UPDATE ${table} SET verification_status = ?, verification_note = ?, reviewed_by = ?, reviewed_at = datetime('now') WHERE id = ?`,
        data.decision, data.note ?? null, req.user!.id, id)
      logActivity(
        req.user!.id,
        data.decision === 'approved'
          ? (type === 'clinic' ? 'Aprobación de clínica' : 'Aprobación de refugio')
          : (type === 'clinic' ? 'Rechazo de clínica' : 'Rechazo de refugio'),
        type,
        id,
        data.note ?? `${row.name}: solicitud ${data.decision === 'approved' ? 'aprobada' : 'rechazada'}.`,
      )
      notify(Number(row.user_id), data.decision === 'approved' ? 'Solicitud aprobada' : 'Solicitud rechazada',
        data.decision === 'approved'
          ? `Tu ${type === 'clinic' ? 'clínica' : 'refugio'} "${row.name}" fue verificada y ya está activa en Huellitas.`
          : `Tu solicitud de registro de "${row.name}" fue rechazada. ${data.note ?? ''}`,
        data.decision === 'approved' ? 'success' : 'warning')
    })
    res.json({ ok: true })
  }),
)

adminRouter.get(
  '/transactions',
  asyncHandler((req, res) => {
    const status = queryString(req.query.status)
    const where = status ? 'WHERE p.status = ?' : ''
    const params = status ? [status] : []
    res.json(all(
      `SELECT p.*, a.date, a.time, a.status AS appointment_status,
              cp.name AS client_name, u.email AS client_email,
              c.name AS clinic_name, s.name AS service_name, pet.name AS pet_name
       FROM payments p
       JOIN appointments a ON a.id = p.appointment_id
       JOIN client_profiles cp ON cp.user_id = a.client_id
       JOIN users u ON u.id = a.client_id
       JOIN clinics c ON c.id = a.clinic_id
       JOIN clinic_services s ON s.id = a.service_id
       JOIN pets pet ON pet.id = a.pet_id
       ${where} ORDER BY p.created_at DESC`,
      ...params,
    ))
  }),
)

adminRouter.get(
  '/transactions/:id',
  asyncHandler((req, res) => {
    const id = queryInt(req.params.id)
    const row = id ? one(
      `SELECT p.*, a.date, a.time, a.status AS appointment_status,
              cp.name AS client_name, u.email AS client_email,
              c.name AS clinic_name, s.name AS service_name
       FROM payments p
       JOIN appointments a ON a.id = p.appointment_id
       JOIN client_profiles cp ON cp.user_id = a.client_id
       JOIN users u ON u.id = a.client_id
       JOIN clinics c ON c.id = a.clinic_id
       JOIN clinic_services s ON s.id = a.service_id
       WHERE p.id = ?`, id,
    ) : undefined
    if (!row) throw notFound('Transacción no encontrada')
    res.json(row)
  }),
)

adminRouter.get(
  '/logs',
  asyncHandler((_req, res) => {
    res.json(all(
      `SELECT l.*, COALESCE(cp.name, 'Administrador') AS admin_name, u.email AS admin_email
       FROM admin_logs l
       JOIN users u ON u.id = l.admin_id
       LEFT JOIN client_profiles cp ON cp.user_id = l.admin_id
       ORDER BY l.created_at DESC LIMIT 200`,
    ))
  }),
)
