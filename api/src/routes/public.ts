import { Router } from 'express'
import type { Request } from 'express'
import { all, one } from '../db.js'
import { asyncHandler, notFound } from '../http.js'
import type { AuthedRequest } from '../types.js'
import { getAnimal, listAnimals, parseList, serializeClinic, serializeShelter } from '../utils.js'
import { queryInt, queryString } from '../validate.js'

export const publicRouter = Router()

function viewerId(req: Request): number {
  return (req as AuthedRequest).user?.id ?? -1
}

publicRouter.get(
  '/stats',
  asyncHandler((_req, res) => {
    const count = (sql: string): number => Number(one(sql)?.total ?? 0)
    res.json({
      clinics: count("SELECT COUNT(*) AS total FROM clinics WHERE verification_status = 'approved'"),
      shelters: count("SELECT COUNT(*) AS total FROM shelters WHERE verification_status = 'approved'"),
      animals: count("SELECT COUNT(*) AS total FROM animals a WHERE a.status = 'available' AND NOT EXISTS (SELECT 1 FROM adoptions ad WHERE ad.animal_id = a.id)"),
      adoptions: count('SELECT COUNT(*) AS total FROM adoptions'),
      appointments: count("SELECT COUNT(*) AS total FROM appointments WHERE status IN ('confirmed', 'completed')"),
      lostPets: count("SELECT COUNT(*) AS total FROM lost_pets WHERE status = 'lost'"),
    })
  }),
)

publicRouter.get(
  '/clinics',
  asyncHandler((req, res) => {
    const search = queryString(req.query.search)
    const city = queryString(req.query.city)
    const where: string[] = ["c.verification_status = 'approved'"]
    const params: unknown[] = [viewerId(req)]
    if (search) {
      where.push('(c.name LIKE ? OR c.description LIKE ? OR c.city LIKE ?)')
      params.push(`%${search}%`, `%${search}%`, `%${search}%`)
    }
    if (city) {
      where.push('c.city LIKE ?')
      params.push(`%${city}%`)
    }
    const rows = all(
      `SELECT c.*,
              (SELECT COUNT(*) FROM clinic_services s WHERE s.clinic_id = c.id AND s.active = 1) AS services_count,
              (SELECT MIN(s.price) FROM clinic_services s WHERE s.clinic_id = c.id AND s.active = 1) AS min_price,
              (SELECT f.id FROM favorites f WHERE f.user_id = ? AND f.target_type = 'clinic' AND f.target_id = c.id) AS favorite_id
       FROM clinics c WHERE ${where.join(' AND ')} ORDER BY c.name ASC`,
      ...params,
    )
    res.json(rows.map((row) => ({ ...serializeClinic(row), is_favorite: Boolean(row.favorite_id) })))
  }),
)

publicRouter.get(
  '/clinics/:id',
  asyncHandler((req, res) => {
    const id = queryInt(req.params.id)
    if (id === undefined) throw notFound()
    const row = one("SELECT * FROM clinics WHERE id = ? AND verification_status = 'approved'", id)
    if (!row) throw notFound('Clínica no encontrada')
    const services = all(
      'SELECT id, name, description, price FROM clinic_services WHERE clinic_id = ? AND active = 1 ORDER BY price ASC',
      id,
    )
    const hours = all(
      'SELECT id, day_of_week, open_time, close_time, slot_minutes, available FROM clinic_hours WHERE clinic_id = ? ORDER BY day_of_week',
      id,
    )
    res.json({ ...serializeClinic(row), services, hours })
  }),
)

publicRouter.get(
  '/clinics/:id/slots',
  asyncHandler((req, res) => {
    const id = queryInt(req.params.id)
    const date = queryString(req.query.date)
    if (id === undefined || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw notFound('Fecha o clínica inválida')
    const clinic = one("SELECT id FROM clinics WHERE id = ? AND verification_status = 'approved'", id)
    if (!clinic) throw notFound('Clínica no encontrada')
    const day = new Date(`${date}T12:00:00`).getDay()
    const hours = one('SELECT * FROM clinic_hours WHERE clinic_id = ? AND day_of_week = ? AND available = 1', id, day)
    if (!hours) {
      res.json([])
      return
    }
    const toMinutes = (time: string) => {
      const [h, m] = String(time).split(':').map(Number)
      return h * 60 + m
    }
    const slotMinutes = Number(hours.slot_minutes ?? 30)
    const occupied = new Set(
      all(
        `SELECT time FROM appointments
         WHERE clinic_id = ? AND date = ? AND status IN ('pending_acceptance', 'confirmed')`,
        id, date,
      ).map((row) => String(row.time)),
    )
    const slots: string[] = []
    for (let minutes = toMinutes(String(hours.open_time)); minutes + slotMinutes <= toMinutes(String(hours.close_time)); minutes += slotMinutes) {
      const time = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
      if (!occupied.has(time)) slots.push(time)
    }
    res.json(slots)
  }),
)

publicRouter.get(
  '/shelters',
  asyncHandler((req, res) => {
    const search = queryString(req.query.search)
    const city = queryString(req.query.city)
    const where: string[] = ["s.verification_status = 'approved'"]
    const params: unknown[] = [viewerId(req)]
    if (search) {
      where.push('(s.name LIKE ? OR s.description LIKE ? OR s.city LIKE ?)')
      params.push(`%${search}%`, `%${search}%`, `%${search}%`)
    }
    if (city) {
      where.push('s.city LIKE ?')
      params.push(`%${city}%`)
    }
    const rows = all(
      `SELECT s.*,
              (SELECT COUNT(*) FROM animals a WHERE a.shelter_id = s.id AND a.status = 'available') AS animals_available,
              (SELECT f.id FROM favorites f WHERE f.user_id = ? AND f.target_type = 'shelter' AND f.target_id = s.id) AS favorite_id
       FROM shelters s WHERE ${where.join(' AND ')} ORDER BY s.name ASC`,
      ...params,
    )
    res.json(rows.map((row) => ({ ...serializeShelter(row), is_favorite: Boolean(row.favorite_id) })))
  }),
)

publicRouter.get(
  '/shelters/:id',
  asyncHandler((req, res) => {
    const id = queryInt(req.params.id)
    if (id === undefined) throw notFound()
    const row = one("SELECT * FROM shelters WHERE id = ? AND verification_status = 'approved'", id)
    if (!row) throw notFound('Refugio no encontrado')
    const animals = listAnimals("WHERE a.shelter_id = ? AND a.status = 'available' ORDER BY a.name ASC", [id])
    res.json({ ...serializeShelter(row), animals })
  }),
)

publicRouter.get(
  '/animals',
  asyncHandler((req, res) => {
    const search = queryString(req.query.search)
    const species = queryString(req.query.species)
    const shelterId = queryInt(req.query.shelterId)
    const where: string[] = [
      'p.available = 1',
      "a.status = 'available'",
      "s.verification_status = 'approved'",
      'NOT EXISTS (SELECT 1 FROM adoptions ad WHERE ad.animal_id = a.id)',
    ]
    const params: unknown[] = [viewerId(req)]
    if (search) {
      where.push('(a.name LIKE ? OR a.description LIKE ?)')
      params.push(`%${search}%`, `%${search}%`)
    }
    if (species === 'dog' || species === 'cat') {
      where.push('a.species = ?')
      params.push(species)
    }
    if (shelterId !== undefined) {
      where.push('a.shelter_id = ?')
      params.push(shelterId)
    }
    const rows = all(
      `SELECT a.*, s.name AS shelter_name, s.city AS shelter_city,
              p.id AS post_id, p.title AS post_title,
              (SELECT f.id FROM favorites f WHERE f.user_id = ? AND f.target_type = 'animal' AND f.target_id = a.id) AS favorite_id
       FROM adoption_posts p
       JOIN animals a ON a.id = p.animal_id
       JOIN shelters s ON s.id = a.shelter_id
       WHERE ${where.join(' AND ')} ORDER BY a.name ASC`,
      ...params,
    )
    res.json(rows.map((row) => ({
      ...row,
      photos: parseList(row.photos),
      vaccines: parseList(row.vaccines),
      treatments: parseList(row.treatments),
      is_favorite: Boolean(row.favorite_id),
    })))
  }),
)

publicRouter.get(
  '/adoptions/completed',
  asyncHandler((req, res) => {
    const search = queryString(req.query.search)
    const species = queryString(req.query.species)
    const where: string[] = ["s.verification_status = 'approved'"]
    const params: unknown[] = []
    if (search) {
      where.push('(a.name LIKE ? OR a.description LIKE ? OR s.name LIKE ?)')
      params.push(`%${search}%`, `%${search}%`, `%${search}%`)
    }
    if (species === 'dog' || species === 'cat') {
      where.push('a.species = ?')
      params.push(species)
    }
    const rows = all(
      `SELECT a.*, s.name AS shelter_name, s.city AS shelter_city, ad.created_at AS adopted_at
       FROM adoptions ad
       JOIN animals a ON a.id = ad.animal_id
       JOIN shelters s ON s.id = ad.shelter_id
       WHERE ${where.join(' AND ')}
       ORDER BY ad.created_at DESC, a.name ASC`,
      ...params,
    )
    res.json(rows.map((row) => ({
      ...row,
      photos: parseList(row.photos),
      vaccines: parseList(row.vaccines),
      treatments: parseList(row.treatments),
    })))
  }),
)

publicRouter.get(
  '/animals/:id',
  asyncHandler((req, res) => {
    const id = queryInt(req.params.id)
    if (id === undefined) throw notFound()
    const post = one(
      `SELECT p.id AS post_id, p.title, p.description AS post_description, p.requirements, p.available
       FROM adoption_posts p WHERE p.animal_id = ? AND p.available = 1`, id,
    )
    if (!post) throw notFound('Animal no disponible para adopción')
    const animal = getAnimal(id)
    if (!animal) throw notFound('Animal no encontrado')
    const viewer = viewerId(req)
    const alreadyApplied = viewer > 0
      ? Boolean(one('SELECT id FROM adoption_applications WHERE animal_id = ? AND applicant_id = ?', id, viewer))
      : false
    res.json({ ...animal, post, already_applied: alreadyApplied })
  }),
)

publicRouter.get(
  '/lost-pets',
  asyncHandler((req, res) => {
    const city = queryString(req.query.city)
    const status = queryString(req.query.status, 'lost')
    const conditions: string[] = []
    const params: unknown[] = []
    if (status === 'lost' || status === 'found') {
      conditions.push('lp.status = ?')
      params.push(status)
    }
    if (city) {
      conditions.push('lp.city LIKE ?')
      params.push(`%${city}%`)
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
    const rows = all(
      `SELECT lp.*, cp.name AS owner_name
       FROM lost_pets lp LEFT JOIN client_profiles cp ON cp.user_id = lp.user_id
       ${where} ORDER BY lp.created_at DESC`,
      ...params,
    )
    res.json(rows)
  }),
)

publicRouter.get(
  '/lost-pets/:id',
  asyncHandler((req, res) => {
    const id = queryInt(req.params.id)
    const row = id ? one('SELECT * FROM lost_pets WHERE id = ?', id) : undefined
    if (!row) throw notFound('Reporte no encontrado')
    res.json(row)
  }),
)
