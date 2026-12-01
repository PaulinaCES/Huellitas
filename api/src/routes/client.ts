import { Router } from 'express'
import { z } from 'zod'
import { currentUserId, requireAuth } from '../auth.js'
import { all, one, run, transaction } from '../db.js'
import { HttpError, asyncHandler, forbidden, notFound } from '../http.js'
import type { AuthedRequest } from '../types.js'
import { notify, reference } from '../utils.js'
import { body, queryInt } from '../validate.js'

export const clientRouter = Router()
clientRouter.use(requireAuth)

const petSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio'),
  species: z.enum(['dog', 'cat', 'other']),
  breed: z.string().trim().optional().nullable(),
  sex: z.enum(['male', 'female', 'unknown']).optional().nullable(),
  birth_date: z.string().optional().nullable(),
  photo_url: z.string().trim().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
})

clientRouter.get(
  '/pets',
  asyncHandler((req: AuthedRequest, res) => {
    const rows = all(
      `SELECT p.*,
              (SELECT COUNT(*) FROM medical_records mr WHERE mr.pet_id = p.id) AS records_count,
              (SELECT COUNT(*) FROM appointments a WHERE a.pet_id = p.id) AS appointments_count
       FROM pets p WHERE p.owner_id = ? ORDER BY p.name ASC`,
      currentUserId(req),
    )
    res.json(rows)
  }),
)

clientRouter.post(
  '/pets',
  asyncHandler((req: AuthedRequest, res) => {
    const data = body(petSchema, req)
    const id = Number(run(
      `INSERT INTO pets (owner_id, name, species, breed, sex, birth_date, photo_url, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      currentUserId(req), data.name, data.species, data.breed ?? null, data.sex ?? 'unknown',
      data.birth_date ?? null, data.photo_url ?? null, data.notes ?? null,
    ).lastInsertRowid)
    res.status(201).json({ id })
  }),
)

clientRouter.get(
  '/pets/:id',
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    const pet = id ? one('SELECT * FROM pets WHERE id = ? AND owner_id = ?', id, currentUserId(req)) : undefined
    if (!pet) throw notFound('Mascota no encontrada')
    const records = all(
      `SELECT mr.*, c.name AS clinic_name FROM medical_records mr
       LEFT JOIN clinics c ON c.id = mr.clinic_id
       WHERE mr.pet_id = ? ORDER BY mr.record_date DESC, mr.id DESC`, id,
    )
    const appointments = all(
      `SELECT a.id, a.date, a.time, a.status, a.total, c.name AS clinic_name, s.name AS service_name
       FROM appointments a JOIN clinics c ON c.id = a.clinic_id
       JOIN clinic_services s ON s.id = a.service_id
       WHERE a.pet_id = ? ORDER BY a.date DESC`, id,
    )
    res.json({ ...pet, records, appointments })
  }),
)

clientRouter.patch(
  '/pets/:id',
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    if (!id || !one('SELECT id FROM pets WHERE id = ? AND owner_id = ?', id, currentUserId(req))) {
      throw notFound('Mascota no encontrada')
    }
    const data = body(petSchema.partial(), req)
    const fields = Object.entries(data)
    if (fields.length) {
      run(`UPDATE pets SET ${fields.map(([key]) => `${key} = ?`).join(', ')} WHERE id = ?`,
        ...fields.map(([, value]) => value ?? null), id)
    }
    res.json({ ok: true })
  }),
)

clientRouter.delete(
  '/pets/:id',
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    if (!id || !one('SELECT id FROM pets WHERE id = ? AND owner_id = ?', id, currentUserId(req))) {
      throw notFound('Mascota no encontrada')
    }
    run('DELETE FROM pets WHERE id = ?', id)
    res.json({ ok: true })
  }),
)

function appointmentView(id: number): Record<string, unknown> | undefined {
  return one(
    `SELECT a.*, c.name AS clinic_name, c.city AS clinic_city, c.address AS clinic_address,
            c.latitude, c.longitude, c.phone AS clinic_phone,
            s.name AS service_name, s.price AS service_price,
            p.name AS pet_name, p.species AS pet_species, p.photo_url AS pet_photo,
            pay.status AS payment_status, pay.provider_reference, pay.failure_reason
     FROM appointments a
     JOIN clinics c ON c.id = a.clinic_id
     JOIN clinic_services s ON s.id = a.service_id
     JOIN pets p ON p.id = a.pet_id
     LEFT JOIN payments pay ON pay.appointment_id = a.id
     WHERE a.id = ?`, id,
  )
}

clientRouter.get(
  '/appointments',
  asyncHandler((req: AuthedRequest, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : ''
    const where = status ? 'AND a.status = ?' : ''
    const params = status ? [currentUserId(req), status] : [currentUserId(req)]
    res.json(all(
      `SELECT a.*, c.name AS clinic_name, c.city AS clinic_city, s.name AS service_name,
              p.name AS pet_name, p.photo_url AS pet_photo,
              pay.status AS payment_status
       FROM appointments a
       JOIN clinics c ON c.id = a.clinic_id
       JOIN clinic_services s ON s.id = a.service_id
       JOIN pets p ON p.id = a.pet_id
       LEFT JOIN payments pay ON pay.appointment_id = a.id
       WHERE a.client_id = ? ${where} ORDER BY a.date DESC, a.time DESC`,
      ...params,
    ))
  }),
)

clientRouter.post(
  '/appointments',
  asyncHandler((req: AuthedRequest, res) => {
    const data = body(z.object({
      clinicId: z.number().int().positive(),
      petId: z.number().int().positive(),
      serviceId: z.number().int().positive(),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida'),
      time: z.string().regex(/^\d{2}:\d{2}$/, 'Horario inválido'),
      notes: z.string().trim().optional(),
    }), req)
    const clientId = currentUserId(req)
    const clinic = one("SELECT id, user_id FROM clinics WHERE id = ? AND verification_status = 'approved'", data.clinicId)
    if (!clinic) throw notFound('Clínica no disponible')
    const service = one('SELECT id, price, name FROM clinic_services WHERE id = ? AND clinic_id = ? AND active = 1', data.serviceId, data.clinicId)
    if (!service) throw notFound('Servicio no disponible')
    if (!one('SELECT id FROM pets WHERE id = ? AND owner_id = ?', data.petId, clientId)) throw notFound('Mascota no encontrada')
    if (data.date < new Date().toISOString().slice(0, 10)) throw new HttpError(400, 'La fecha debe ser futura')
    const day = new Date(`${data.date}T12:00:00`).getDay()
    const hours = one('SELECT * FROM clinic_hours WHERE clinic_id = ? AND day_of_week = ? AND available = 1', data.clinicId, day)
    if (!hours) throw new HttpError(400, 'La clínica no atiende ese día')
    if (data.time < String(hours.open_time) || data.time > String(hours.close_time)) {
      throw new HttpError(400, `El horario de atención es de ${hours.open_time} a ${hours.close_time}`)
    }
    const conflict = one(
      `SELECT id FROM appointments
       WHERE clinic_id = ? AND date = ? AND time = ? AND status IN ('pending_acceptance', 'confirmed')`,
      data.clinicId, data.date, data.time,
    )
    if (conflict) throw new HttpError(409, 'Ese horario ya está reservado')

    const id = Number(run(
      `INSERT INTO appointments (client_id, clinic_id, pet_id, service_id, date, time, total, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      clientId, data.clinicId, data.petId, data.serviceId, data.date, data.time,
      Number(service.price), data.notes ?? null,
    ).lastInsertRowid)
    res.status(201).json(appointmentView(id))
  }),
)

clientRouter.post(
  '/appointments/:id/pay',
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    const userId = currentUserId(req)
    const appointment = id
      ? one('SELECT * FROM appointments WHERE id = ? AND client_id = ?', id, userId)
      : undefined
    if (!appointment) throw notFound('Reservación no encontrada')
    if (appointment.status !== 'pending_payment') throw new HttpError(409, 'Esta reservación no está pendiente de pago')
    const simulateFailure = body(z.object({ simulateFailure: z.boolean().optional() }), req).simulateFailure === true

    const result = transaction(() => {
      const paymentId = Number(run(
        `INSERT INTO payments (appointment_id, client_id, amount, status, provider_reference, failure_reason)
         VALUES (?, ?, ?, ?, ?, ?)`,
        id, userId, appointment.total, simulateFailure ? 'failed' : 'succeeded',
        simulateFailure ? null : reference('SIM'), simulateFailure ? 'Pago rechazado por el proveedor (simulación)' : null,
      ).lastInsertRowid)
      const paymentStatus = simulateFailure ? 'failed' : 'succeeded'
      run('UPDATE appointments SET payment_status = ?, status = ? WHERE id = ?',
        paymentStatus, simulateFailure ? 'payment_failed' : 'pending_acceptance', id)
      if (!simulateFailure) {
        const clinic = one('SELECT user_id, name FROM clinics WHERE id = ?', appointment.clinic_id)
        if (clinic) {
          notify(Number(clinic.user_id), 'Nueva solicitud de reservación',
            `Tienes una nueva solicitud de cita para el ${appointment.date} a las ${appointment.time}.`,
            'appointment', '/clinica/solicitudes')
        }
      }
      return paymentId
    })
    res.json({ paymentId: result, status: simulateFailure ? 'payment_failed' : 'pending_acceptance' })
  }),
)

clientRouter.post(
  '/appointments/:id/cancel',
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    const userId = currentUserId(req)
    const appointment = id
      ? one('SELECT * FROM appointments WHERE id = ? AND client_id = ?', id, userId)
      : undefined
    if (!appointment) throw notFound('Reservación no encontrada')
    if (!['pending_payment', 'pending_acceptance', 'confirmed'].includes(String(appointment.status))) {
      throw new HttpError(409, 'Esta reservación ya no puede cancelarse')
    }
    transaction(() => {
      if (appointment.payment_status === 'succeeded') {
        run("UPDATE payments SET status = 'refund_pending', updated_at = datetime('now') WHERE appointment_id = ? AND status = 'succeeded'", id)
        run('UPDATE appointments SET payment_status = ?, status = ? WHERE id = ?', 'refund_pending', 'refund_pending', id)
        const clinic = one('SELECT user_id FROM clinics WHERE id = ?', appointment.clinic_id)
        if (clinic) {
          notify(Number(clinic.user_id), 'Cita cancelada', 'El cliente canceló una cita y se solicitó el reembolso.', 'payment', '/clinica/pagos')
        }
      } else {
        run('UPDATE appointments SET status = ?, payment_status = ? WHERE id = ?', 'cancelled', appointment.payment_status, id)
      }
      notify(userId, 'Reservación cancelada', 'Tu reservación fue cancelada. Te avisaremos cuando el reembolso sea confirmado.', 'appointment', '/cliente/citas')
    })
    res.json({ ok: true })
  }),
)

clientRouter.get(
  '/payments',
  asyncHandler((req: AuthedRequest, res) => {
    res.json(all(
      `SELECT p.*, a.date, a.time, a.status AS appointment_status,
              c.name AS clinic_name, s.name AS service_name, pet.name AS pet_name
       FROM payments p
       JOIN appointments a ON a.id = p.appointment_id
       JOIN clinics c ON c.id = a.clinic_id
       JOIN clinic_services s ON s.id = a.service_id
       JOIN pets pet ON pet.id = a.pet_id
       WHERE p.client_id = ? ORDER BY p.created_at DESC`,
      currentUserId(req),
    ))
  }),
)

clientRouter.get(
  '/favorites',
  asyncHandler((req: AuthedRequest, res) => {
    const userId = currentUserId(req)
    const clinics = all(
      `SELECT c.id, c.name, c.city, c.photos, c.description, c.verification_status
       FROM favorites f JOIN clinics c ON c.id = f.target_id
       WHERE f.user_id = ? AND f.target_type = 'clinic' ORDER BY f.created_at DESC`, userId,
    ).map((row) => ({ ...row, photos: JSON.parse(String(row.photos ?? '[]')) }))
    const shelters = all(
      `SELECT s.id, s.name, s.city, s.photos, s.description
       FROM favorites f JOIN shelters s ON s.id = f.target_id
       WHERE f.user_id = ? AND f.target_type = 'shelter' ORDER BY f.created_at DESC`, userId,
    ).map((row) => ({ ...row, photos: JSON.parse(String(row.photos ?? '[]')) }))
    const animals = all(
      `SELECT a.id, a.name, a.species, a.photos, a.status
       FROM favorites f JOIN animals a ON a.id = f.target_id
       WHERE f.user_id = ? AND f.target_type = 'animal' ORDER BY f.created_at DESC`, userId,
    ).map((row) => ({ ...row, photos: JSON.parse(String(row.photos ?? '[]')) }))
    res.json({ clinics, shelters, animals })
  }),
)

clientRouter.post(
  '/favorites',
  asyncHandler((req: AuthedRequest, res) => {
    const data = body(z.object({
      targetType: z.enum(['clinic', 'shelter', 'animal']),
      targetId: z.number().int().positive(),
    }), req)
    const table = data.targetType === 'clinic' ? 'clinics' : data.targetType === 'shelter' ? 'shelters' : 'animals'
    if (!one(`SELECT id FROM ${table} WHERE id = ?`, data.targetId)) throw notFound('Elemento no encontrado')
    const existing = one('SELECT id FROM favorites WHERE user_id = ? AND target_type = ? AND target_id = ?',
      currentUserId(req), data.targetType, data.targetId)
    if (existing) {
      run('DELETE FROM favorites WHERE id = ?', existing.id)
      res.json({ favorited: false })
      return
    }
    run('INSERT INTO favorites (user_id, target_type, target_id) VALUES (?, ?, ?)',
      currentUserId(req), data.targetType, data.targetId)
    res.status(201).json({ favorited: true })
  }),
)

clientRouter.delete(
  '/favorites/:type/:id',
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    const type = req.params.type
    if (!['clinic', 'shelter', 'animal'].includes(type) || id === undefined) throw notFound()
    run('DELETE FROM favorites WHERE user_id = ? AND target_type = ? AND target_id = ?',
      currentUserId(req), type, id)
    res.json({ ok: true })
  }),
)

clientRouter.get(
  '/notifications',
  asyncHandler((req: AuthedRequest, res) => {
    res.json(all('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50', currentUserId(req)))
  }),
)

clientRouter.patch(
  '/notifications/:id/read',
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    if (!id) throw notFound()
    run('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', id, currentUserId(req))
    res.json({ ok: true })
  }),
)

clientRouter.patch(
  '/notifications/read-all',
  asyncHandler((req: AuthedRequest, res) => {
    run('UPDATE notifications SET is_read = 1 WHERE user_id = ?', currentUserId(req))
    res.json({ ok: true })
  }),
)

const lostPetSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio'),
  species: z.enum(['dog', 'cat', 'other']),
  description: z.string().trim().optional().nullable(),
  last_seen_at: z.string().min(1, 'La fecha es obligatoria'),
  city: z.string().trim().optional().nullable(),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
  photo_url: z.string().trim().optional().nullable(),
  contact_phone: z.string().trim().optional().nullable(),
  status: z.enum(['lost', 'found', 'closed']).optional(),
})

clientRouter.get(
  '/lost-pets',
  asyncHandler((req: AuthedRequest, res) => {
    res.json(all('SELECT * FROM lost_pets WHERE user_id = ? ORDER BY created_at DESC', currentUserId(req)))
  }),
)

clientRouter.post(
  '/lost-pets',
  asyncHandler((req: AuthedRequest, res) => {
    const data = body(lostPetSchema, req)
    const id = Number(run(
      `INSERT INTO lost_pets (user_id, name, species, description, last_seen_at, city, latitude, longitude, photo_url, contact_phone, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      currentUserId(req), data.name, data.species, data.description ?? null, data.last_seen_at,
      data.city ?? null, data.latitude ?? null, data.longitude ?? null, data.photo_url ?? null,
      data.contact_phone ?? null, data.status ?? 'lost',
    ).lastInsertRowid)
    res.status(201).json({ id })
  }),
)

clientRouter.patch(
  '/lost-pets/:id',
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    if (!id || !one('SELECT id FROM lost_pets WHERE id = ? AND user_id = ?', id, currentUserId(req))) {
      throw notFound('Reporte no encontrado')
    }
    const data = body(lostPetSchema.partial(), req)
    const fields = Object.entries(data)
    if (fields.length) {
      run(`UPDATE lost_pets SET ${fields.map(([key]) => `${key} = ?`).join(', ')} WHERE id = ?`,
        ...fields.map(([, value]) => value ?? null), id)
    }
    res.json({ ok: true })
  }),
)

clientRouter.delete(
  '/lost-pets/:id',
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    if (!id || !one('SELECT id FROM lost_pets WHERE id = ? AND user_id = ?', id, currentUserId(req))) {
      throw notFound('Reporte no encontrado')
    }
    run('DELETE FROM lost_pets WHERE id = ?', id)
    res.json({ ok: true })
  }),
)
