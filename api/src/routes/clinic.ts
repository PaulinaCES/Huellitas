import { Router } from 'express'
import { z } from 'zod'
import { requireAuth, requireVerifiedClinic } from '../auth.js'
import { all, one, run, stringifyJson, transaction } from '../db.js'
import { HttpError, asyncHandler, notFound } from '../http.js'
import type { AuthedRequest } from '../types.js'
import { notify, parseList, serializeClinic } from '../utils.js'
import { body, queryInt, queryString } from '../validate.js'
import type { NextFunction, Request, Response } from 'express'

export const clinicRouter = Router()
clinicRouter.use(requireAuth)

function clinicId(req: AuthedRequest): number {
  if (!req.user?.clinicId) throw new HttpError(403, 'No tienes una clínica registrada')
  return req.user.clinicId
}

const verifiedOnly = (req: Request, res: Response, next: NextFunction): void => {
  requireVerifiedClinic(req as AuthedRequest, res, next)
}

clinicRouter.get(
  '/',
  asyncHandler((req: AuthedRequest, res) => {
    const id = clinicId(req)
    const row = one('SELECT * FROM clinics WHERE id = ?', id)
    if (!row) throw notFound('Clínica no encontrada')
    res.json({
      ...serializeClinic(row),
      services_count: Number(one('SELECT COUNT(*) AS total FROM clinic_services WHERE clinic_id = ?', id)?.total ?? 0),
      hours_count: Number(one('SELECT COUNT(*) AS total FROM clinic_hours WHERE clinic_id = ?', id)?.total ?? 0),
    })
  }),
)

clinicRouter.patch(
  '/',
  asyncHandler((req: AuthedRequest, res) => {
    const id = clinicId(req)
    const data = body(z.object({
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
    }), req)
    const fields = Object.entries(data).map(([key, value]) =>
      [key, key === 'photos' || key === 'documents' ? stringifyJson(value) : (value ?? null)] as const,
    )
    if (fields.length) {
      run(`UPDATE clinics SET ${fields.map(([key]) => `${key} = ?`).join(', ')} WHERE id = ?`,
        ...fields.map(([, value]) => value), id)
    }
    const row = one('SELECT * FROM clinics WHERE id = ?', id)
    res.json(row ? serializeClinic(row) : {})
  }),
)

clinicRouter.post(
  '/photos',
  asyncHandler((req: AuthedRequest, res) => {
    const id = clinicId(req)
    const data = body(z.object({ photos: z.array(z.string().url()).min(1) }), req)
    const current = one('SELECT photos FROM clinics WHERE id = ?', id)
    const photos = parseList(current?.photos)
    const merged = [...new Set([...photos, ...data.photos])]
    run('UPDATE clinics SET photos = ? WHERE id = ?', stringifyJson(merged), id)
    res.json({ photos: merged })
  }),
)

clinicRouter.get(
  '/services',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    res.json(all('SELECT * FROM clinic_services WHERE clinic_id = ? ORDER BY id ASC', clinicId(req)))
  }),
)

clinicRouter.post(
  '/services',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const data = body(z.object({
      name: z.string().trim().min(1, 'El nombre del servicio es obligatorio'),
      description: z.string().trim().optional().nullable(),
      price: z.number().nonnegative('El precio no puede ser negativo'),
      active: z.boolean().optional(),
    }), req)
    const id = Number(run(
      'INSERT INTO clinic_services (clinic_id, name, description, price, active) VALUES (?, ?, ?, ?, ?)',
      clinicId(req), data.name, data.description ?? null, data.price, data.active === false ? 0 : 1,
    ).lastInsertRowid)
    res.status(201).json({ id })
  }),
)

clinicRouter.patch(
  '/services/:id',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    if (!id || !one('SELECT id FROM clinic_services WHERE id = ? AND clinic_id = ?', id, clinicId(req))) {
      throw notFound('Servicio no encontrado')
    }
    const data = body(z.object({
      name: z.string().trim().min(1).optional(),
      description: z.string().trim().nullable().optional(),
      price: z.number().nonnegative().optional(),
      active: z.boolean().optional(),
    }), req)
    const fields = Object.entries(data).map(([key, value]) =>
      [key, key === 'active' ? (value ? 1 : 0) : (value ?? null)] as const,
    )
    if (fields.length) {
      run(`UPDATE clinic_services SET ${fields.map(([key]) => `${key} = ?`).join(', ')} WHERE id = ?`,
        ...fields.map(([, value]) => value), id)
    }
    res.json({ ok: true })
  }),
)

clinicRouter.delete(
  '/services/:id',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    if (!id || !one('SELECT id FROM clinic_services WHERE id = ? AND clinic_id = ?', id, clinicId(req))) {
      throw notFound('Servicio no encontrado')
    }
    const used = one('SELECT COUNT(*) AS total FROM appointments WHERE service_id = ?', id)
    if (Number(used?.total ?? 0) > 0) {
      run('UPDATE clinic_services SET active = 0 WHERE id = ?', id)
    } else {
      run('DELETE FROM clinic_services WHERE id = ?', id)
    }
    res.json({ ok: true })
  }),
)

clinicRouter.get(
  '/hours',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    res.json(all('SELECT * FROM clinic_hours WHERE clinic_id = ? ORDER BY day_of_week', clinicId(req)))
  }),
)

clinicRouter.put(
  '/hours',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const data = body(z.object({
      hours: z.array(z.object({
        day_of_week: z.number().int().min(0).max(6),
        open_time: z.string().regex(/^\d{2}:\d{2}$/),
        close_time: z.string().regex(/^\d{2}:\d{2}$/),
        slot_minutes: z.number().int().min(15).max(240).optional(),
        available: z.boolean().optional(),
      })),
    }), req)
    const cid = clinicId(req)
    transaction(() => {
      run('DELETE FROM clinic_hours WHERE clinic_id = ?', cid)
      for (const h of data.hours) {
        run(
          `INSERT INTO clinic_hours (clinic_id, day_of_week, open_time, close_time, slot_minutes, available)
           VALUES (?, ?, ?, ?, ?, ?)`,
          cid, h.day_of_week, h.open_time, h.close_time, h.slot_minutes ?? 30, h.available === false ? 0 : 1,
        )
      }
    })
    res.json({ ok: true })
  }),
)

function clinicAppointments(req: Request, cid: number) {
  const status = queryString(req.query.status)
  const where = status ? 'AND a.status = ?' : ''
  const params: unknown[] = status ? [cid, status] : [cid]
  return all(
    `SELECT a.*, cp.name AS client_name, cp.phone AS client_phone,
            p.name AS pet_name, p.species AS pet_species, p.photo_url AS pet_photo,
            s.name AS service_name, pay.status AS payment_status
     FROM appointments a
     JOIN client_profiles cp ON cp.user_id = a.client_id
     JOIN pets p ON p.id = a.pet_id
     JOIN clinic_services s ON s.id = a.service_id
     LEFT JOIN payments pay ON pay.appointment_id = a.id
     WHERE a.clinic_id = ? ${where} ORDER BY a.date ASC, a.time ASC`,
    ...params,
  )
}

clinicRouter.get(
  '/appointments',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    res.json(clinicAppointments(req, clinicId(req)))
  }),
)

clinicRouter.get(
  '/requests',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    res.json(clinicAppointments(req, clinicId(req)).filter((row) => row.status === 'pending_acceptance'))
  }),
)

function decideAppointment(req: AuthedRequest, accept: boolean): void {
  const id = queryInt(req.params.id)
  const cid = clinicId(req)
  const appointment = id
    ? one('SELECT * FROM appointments WHERE id = ? AND clinic_id = ?', id, cid)
    : undefined
  if (!appointment) throw notFound('Solicitud no encontrada')
  if (appointment.status !== 'pending_acceptance') {
    throw new HttpError(409, 'Esta solicitud ya fue respondida')
  }
  transaction(() => {
    if (accept) {
      run("UPDATE appointments SET status = 'confirmed', decided_at = datetime('now') WHERE id = ?", id)
      notify(Number(appointment.client_id), 'Cita confirmada',
        `Tu cita del ${appointment.date} a las ${appointment.time} fue confirmada.`, 'appointment', '/cliente/citas')
    } else {
      run("UPDATE appointments SET status = 'rejected', decided_at = datetime('now') WHERE id = ?", id)
      run("UPDATE payments SET status = 'refund_pending', updated_at = datetime('now') WHERE appointment_id = ? AND status = 'succeeded'", id)
      notify(Number(appointment.client_id), 'Cita rechazada',
        'La clínica no pudo aceptar tu cita. Se inició tu reembolso completo.', 'payment', '/cliente/pagos')
    }
  })
}

clinicRouter.post(
  '/appointments/:id/accept',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    decideAppointment(req, true)
    res.json({ ok: true })
  }),
)

clinicRouter.post(
  '/appointments/:id/reject',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    decideAppointment(req, false)
    res.json({ ok: true })
  }),
)

clinicRouter.post(
  '/appointments/:id/complete',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    const cid = clinicId(req)
    const appointment = id
      ? one("SELECT * FROM appointments WHERE id = ? AND clinic_id = ? AND status = 'confirmed'", id, cid)
      : undefined
    if (!appointment) throw notFound('Cita confirmada no encontrada')
    run("UPDATE appointments SET status = 'completed', completed_at = datetime('now') WHERE id = ?", id)
    notify(Number(appointment.client_id), 'Cita completada',
      'Tu cita fue marcada como completada. Puedes consultar el expediente de tu mascota.', 'appointment', '/cliente/citas')
    res.json({ ok: true })
  }),
)

clinicRouter.get(
  '/records',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const search = queryString(req.query.search)
    const cid = clinicId(req)
    const params: unknown[] = [cid]
    const searchClause = search ? 'AND (p.name LIKE ? OR cp.name LIKE ?)' : ''
    if (search) params.push(`%${search}%`, `%${search}%`)
    res.json(all(
      `SELECT mr.*, p.name AS pet_name, p.species AS pet_species, p.photo_url AS pet_photo,
              cp.name AS client_name, cp.phone AS client_phone, c.name AS clinic_name
       FROM medical_records mr
       JOIN pets p ON p.id = mr.pet_id
       JOIN client_profiles cp ON cp.user_id = p.owner_id
       LEFT JOIN clinics c ON c.id = mr.clinic_id
       WHERE p.id IN (SELECT pet_id FROM appointments WHERE clinic_id = ?) ${searchClause}
       ORDER BY mr.record_date DESC, mr.id DESC`,
      ...params,
    ))
  }),
)

clinicRouter.post(
  '/records',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const cid = clinicId(req)
    const data = body(z.object({
      petId: z.number().int().positive(),
      appointmentId: z.number().int().positive().optional(),
      type: z.enum(['consulta', 'vacuna', 'tratamiento', 'procedimiento']),
      title: z.string().trim().min(1),
      description: z.string().trim().optional().nullable(),
      record_date: z.string().min(1),
    }), req)
    const attended = one(
      `SELECT a.id FROM appointments a
       WHERE a.clinic_id = ? AND a.pet_id = ? AND a.status IN ('confirmed', 'completed')
       ${data.appointmentId ? 'AND a.id = ?' : ''}`,
      ...(data.appointmentId ? [cid, data.petId, data.appointmentId] : [cid, data.petId]),
    )
    if (!attended) throw new HttpError(403, 'Solo puedes registrar expedientes de mascotas atendidas en tu clínica')
    const pet = one('SELECT owner_id, name FROM pets WHERE id = ?', data.petId)
    const id = Number(run(
      `INSERT INTO medical_records (pet_id, clinic_id, appointment_id, type, title, description, record_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      data.petId, cid, data.appointmentId ?? attended.id, data.type, data.title,
      data.description ?? null, data.record_date,
    ).lastInsertRowid)
    if (pet) {
      notify(Number(pet.owner_id), 'Nuevo registro en el expediente',
        `Se agregó "${data.title}" al expediente de ${pet.name}.`, 'info', `/cliente/mascotas/${data.petId}`)
    }
    res.status(201).json({ id })
  }),
)

clinicRouter.get(
  '/clients',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const cid = clinicId(req)
    const clients = all(
      `SELECT cp.user_id, cp.name, cp.phone, cp.city,
              COUNT(DISTINCT a.id) AS appointments_count,
              MAX(a.date) AS last_visit
       FROM appointments a JOIN client_profiles cp ON cp.user_id = a.client_id
       WHERE a.clinic_id = ? GROUP BY cp.user_id ORDER BY last_visit DESC`,
      cid,
    )
    res.json(clients.map((client) => ({
      ...client,
      pets: all(
        `SELECT DISTINCT p.id, p.name, p.species, p.photo_url
         FROM pets p JOIN appointments a ON a.pet_id = p.id
         WHERE a.clinic_id = ? AND p.owner_id = ? ORDER BY p.name`,
        cid, client.user_id,
      ),
    })))
  }),
)

clinicRouter.get(
  '/payments',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    res.json(all(
      `SELECT p.*, a.date, a.time, a.status AS appointment_status,
              cp.name AS client_name, pet.name AS pet_name, s.name AS service_name
       FROM payments p
       JOIN appointments a ON a.id = p.appointment_id
       JOIN client_profiles cp ON cp.user_id = a.client_id
       JOIN pets pet ON pet.id = a.pet_id
       JOIN clinic_services s ON s.id = a.service_id
       WHERE a.clinic_id = ? ORDER BY p.created_at DESC`,
      clinicId(req),
    ))
  }),
)

clinicRouter.get(
  '/stats',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const cid = clinicId(req)
    const value = (sql: string): number => Number(one(sql, cid)?.total ?? 0)
    const revenue = Number(one(
      "SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE status = 'succeeded' AND appointment_id IN (SELECT id FROM appointments WHERE clinic_id = ?)",
      cid,
    )?.total ?? 0)
    res.json({
      consultations: value("SELECT COUNT(*) AS total FROM appointments WHERE clinic_id = ? AND status IN ('confirmed', 'completed')"),
      appointments: value('SELECT COUNT(*) AS total FROM appointments WHERE clinic_id = ?'),
      completed: value("SELECT COUNT(*) AS total FROM appointments WHERE clinic_id = ? AND status = 'completed'"),
      pending: value("SELECT COUNT(*) AS total FROM appointments WHERE clinic_id = ? AND status = 'pending_acceptance'"),
      clients: value('SELECT COUNT(DISTINCT client_id) AS total FROM appointments WHERE clinic_id = ?'),
      revenue,
      records: value('SELECT COUNT(*) AS total FROM medical_records WHERE clinic_id = ?'),
    })
  }),
)
