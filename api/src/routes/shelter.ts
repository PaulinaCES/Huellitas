import { Router } from 'express'
import type { NextFunction, Request, Response } from 'express'
import { z } from 'zod'
import { requireAuth, requireVerifiedShelter } from '../auth.js'
import { all, one, run, stringifyJson, transaction } from '../db.js'
import { HttpError, asyncHandler, notFound } from '../http.js'
import type { AuthedRequest } from '../types.js'
import { getAnimal, listAnimals, notify, parseList, serializeShelter } from '../utils.js'
import { body, queryInt, queryString } from '../validate.js'

export const shelterRouter = Router()
shelterRouter.use(requireAuth)

function shelterId(req: AuthedRequest): number {
  if (!req.user?.shelterId) throw new HttpError(403, 'No tienes un refugio registrado')
  return req.user.shelterId
}

const verifiedOnly = (req: Request, res: Response, next: NextFunction): void => {
  requireVerifiedShelter(req as AuthedRequest, res, next)
}

shelterRouter.get(
  '/',
  asyncHandler((req: AuthedRequest, res) => {
    const id = shelterId(req)
    const row = one('SELECT * FROM shelters WHERE id = ?', id)
    if (!row) throw notFound('Refugio no encontrado')
    res.json({
      ...serializeShelter(row),
      animals_count: Number(one('SELECT COUNT(*) AS total FROM animals WHERE shelter_id = ?', id)?.total ?? 0),
      available_count: Number(one("SELECT COUNT(*) AS total FROM animals WHERE shelter_id = ? AND status = 'available'", id)?.total ?? 0),
    })
  }),
)

shelterRouter.patch(
  '/',
  asyncHandler((req: AuthedRequest, res) => {
    const id = shelterId(req)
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
      run(`UPDATE shelters SET ${fields.map(([key]) => `${key} = ?`).join(', ')} WHERE id = ?`,
        ...fields.map(([, value]) => value), id)
    }
    const row = one('SELECT * FROM shelters WHERE id = ?', id)
    res.json(row ? serializeShelter(row) : {})
  }),
)

shelterRouter.post(
  '/photos',
  asyncHandler((req: AuthedRequest, res) => {
    const id = shelterId(req)
    const data = body(z.object({ photos: z.array(z.string().url()).min(1) }), req)
    const current = one('SELECT photos FROM shelters WHERE id = ?', id)
    const photos = parseList(current?.photos)
    const merged = [...new Set([...photos, ...data.photos])]
    run('UPDATE shelters SET photos = ? WHERE id = ?', stringifyJson(merged), id)
    res.json({ photos: merged })
  }),
)

const animalSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio'),
  species: z.enum(['dog', 'cat']),
  approximate_age: z.string().trim().optional().nullable(),
  sex: z.enum(['male', 'female', 'unknown']).optional().nullable(),
  health_status: z.string().trim().optional().nullable(),
  description: z.string().trim().optional().nullable(),
  photos: z.array(z.string()).optional(),
  vaccines: z.array(z.string()).optional(),
  treatments: z.array(z.string()).optional(),
  status: z.enum(['available', 'in_process', 'adopted', 'withdrawn']).optional(),
})

shelterRouter.get(
  '/animals',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const search = queryString(req.query.search)
    const params: unknown[] = [shelterId(req)]
    const clause = search ? 'AND (a.name LIKE ? OR a.description LIKE ?)' : ''
    if (search) params.push(`%${search}%`, `%${search}%`)
    res.json(listAnimals(`WHERE a.shelter_id = ? ${clause} ORDER BY a.name ASC`, params))
  }),
)

shelterRouter.post(
  '/animals',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const data = body(animalSchema, req)
    const id = Number(run(
      `INSERT INTO animals (shelter_id, name, species, approximate_age, sex, health_status, description,
                            photos, vaccines, treatments, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      shelterId(req), data.name, data.species, data.approximate_age ?? null, data.sex ?? 'unknown',
      data.health_status ?? null, data.description ?? null, stringifyJson(data.photos ?? []),
      stringifyJson(data.vaccines ?? []), stringifyJson(data.treatments ?? []), data.status ?? 'available',
    ).lastInsertRowid)
    res.status(201).json({ id })
  }),
)

shelterRouter.get(
  '/animals/:id',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    const animal = id ? getAnimal(id) : undefined
    if (!animal || Number(animal.shelter_id) !== shelterId(req)) throw notFound('Animal no encontrado')
    const post = one('SELECT * FROM adoption_posts WHERE animal_id = ?', id)
    res.json({ ...animal, post: post ?? null })
  }),
)

shelterRouter.patch(
  '/animals/:id',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    if (!id || !one('SELECT id FROM animals WHERE id = ? AND shelter_id = ?', id, shelterId(req))) {
      throw notFound('Animal no encontrado')
    }
    const data = body(animalSchema.partial(), req)
    const fields = Object.entries(data).map(([key, value]) =>
      [key, ['photos', 'vaccines', 'treatments'].includes(key) ? stringifyJson(value) : (value ?? null)] as const,
    )
    if (fields.length) {
      run(`UPDATE animals SET ${fields.map(([key]) => `${key} = ?`).join(', ')} WHERE id = ?`,
        ...fields.map(([, value]) => value), id)
    }
    res.json({ ok: true })
  }),
)

shelterRouter.delete(
  '/animals/:id',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    if (!id || !one('SELECT id FROM animals WHERE id = ? AND shelter_id = ?', id, shelterId(req))) {
      throw notFound('Animal no encontrado')
    }
    if (one('SELECT id FROM adoptions WHERE animal_id = ?', id)) {
      throw new HttpError(409, 'No se puede eliminar un animal con una adopción formalizada')
    }
    run('DELETE FROM animals WHERE id = ?', id)
    res.json({ ok: true })
  }),
)

shelterRouter.get(
  '/posts',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    res.json(all(
      `SELECT p.*, a.name AS animal_name, a.species AS animal_species, a.photos AS animal_photos,
              (SELECT COUNT(*) FROM adoption_applications aa WHERE aa.post_id = p.id) AS applications_count
       FROM adoption_posts p JOIN animals a ON a.id = p.animal_id
       WHERE p.shelter_id = ? ORDER BY p.published_at DESC`,
      shelterId(req),
    ).map((row) => ({ ...row, animal_photos: parseList(row.animal_photos) })))
  }),
)

shelterRouter.post(
  '/posts',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const data = body(z.object({
      animalId: z.number().int().positive(),
      title: z.string().trim().min(1),
      description: z.string().trim().optional().nullable(),
      requirements: z.string().trim().optional().nullable(),
    }), req)
    const sid = shelterId(req)
    const animal = one('SELECT * FROM animals WHERE id = ? AND shelter_id = ?', data.animalId, sid)
    if (!animal) throw notFound('Animal no encontrado')
    const existing = one('SELECT id FROM adoption_posts WHERE animal_id = ?', data.animalId)
    if (existing) throw new HttpError(409, 'Este animal ya tiene una publicación')
    const id = Number(run(
      `INSERT INTO adoption_posts (animal_id, shelter_id, title, description, requirements)
       VALUES (?, ?, ?, ?, ?)`,
      data.animalId, sid, data.title, data.description ?? null, data.requirements ?? null,
    ).lastInsertRowid)
    res.status(201).json({ id })
  }),
)

shelterRouter.patch(
  '/posts/:id',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    if (!id || !one('SELECT id FROM adoption_posts WHERE id = ? AND shelter_id = ?', id, shelterId(req))) {
      throw notFound('Publicación no encontrada')
    }
    const data = body(z.object({
      title: z.string().trim().min(1).optional(),
      description: z.string().trim().nullable().optional(),
      requirements: z.string().trim().nullable().optional(),
      available: z.boolean().optional(),
    }), req)
    const fields = Object.entries(data).map(([key, value]) =>
      [key, key === 'available' ? (value ? 1 : 0) : (value ?? null)] as const,
    )
    if (fields.length) {
      run(`UPDATE adoption_posts SET ${fields.map(([key]) => `${key} = ?`).join(', ')}, updated_at = datetime('now') WHERE id = ?`,
        ...fields.map(([, value]) => value), id)
    }
    res.json({ ok: true })
  }),
)

shelterRouter.delete(
  '/posts/:id',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    if (!id || !one('SELECT id FROM adoption_posts WHERE id = ? AND shelter_id = ?', id, shelterId(req))) {
      throw notFound('Publicación no encontrada')
    }
    if (one('SELECT id FROM adoption_applications WHERE post_id = ?', id)) {
      run('UPDATE adoption_posts SET available = 0, updated_at = datetime(\'now\') WHERE id = ?', id)
    } else {
      run('DELETE FROM adoption_posts WHERE id = ?', id)
    }
    res.json({ ok: true })
  }),
)

function applicationDetail(id: number): Record<string, unknown> | undefined {
  const row = one(
    `SELECT aa.*, a.name AS animal_name, a.species AS animal_species, a.photos AS animal_photos,
            p.title AS post_title, cp.name AS applicant_name, cp.phone AS applicant_phone, cp.city AS applicant_city
     FROM adoption_applications aa
     JOIN animals a ON a.id = aa.animal_id
     JOIN adoption_posts p ON p.id = aa.post_id
     JOIN client_profiles cp ON cp.user_id = aa.applicant_id
     WHERE aa.id = ?`, id,
  )
  if (!row) return undefined
  return {
    ...row,
    animal_photos: parseList(row.animal_photos),
    interviews: all('SELECT * FROM interviews WHERE application_id = ? ORDER BY scheduled_at DESC', id),
    evaluations: all('SELECT * FROM evaluations WHERE application_id = ? ORDER BY created_at DESC', id),
    adoption: all('SELECT * FROM adoptions WHERE application_id = ?', id)[0] ?? null,
  }
}

shelterRouter.get(
  '/applications',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const status = queryString(req.query.status)
    const params: unknown[] = [shelterId(req)]
    const clause = status ? 'AND aa.status = ?' : ''
    if (status) params.push(status)
    res.json(all(
      `SELECT aa.*, a.name AS animal_name, a.photos AS animal_photos, a.species AS animal_species,
              cp.name AS applicant_name, cp.phone AS applicant_phone,
              p.title AS post_title
       FROM adoption_applications aa
       JOIN animals a ON a.id = aa.animal_id
       JOIN client_profiles cp ON cp.user_id = aa.applicant_id
       JOIN adoption_posts p ON p.id = aa.post_id
       WHERE aa.shelter_id = ? ${clause} ORDER BY aa.created_at DESC`,
      ...params,
    ).map((row) => ({ ...row, animal_photos: parseList(row.animal_photos) })))
  }),
)

shelterRouter.get(
  '/applications/:id',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    const application = id ? applicationDetail(id) : undefined
    if (!application || Number(application.shelter_id) !== shelterId(req)) throw notFound('Solicitud no encontrada')
    res.json(application)
  }),
)

shelterRouter.patch(
  '/applications/:id/status',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    const application = id
      ? one('SELECT * FROM adoption_applications WHERE id = ? AND shelter_id = ?', id, shelterId(req))
      : undefined
    if (!application) throw notFound('Solicitud no encontrada')
    const data = body(z.object({ status: z.enum(['submitted', 'reviewing', 'interview', 'approved', 'rejected', 'finalized']) }), req)
    run('UPDATE adoption_applications SET status = ?, updated_at = datetime(\'now\') WHERE id = ?', data.status, id)
    res.json({ ok: true })
  }),
)

function requireApplication(req: AuthedRequest): { id: number; application: Record<string, unknown> } {
  const id = queryInt(req.params.id)
  const application = id
    ? one('SELECT * FROM adoption_applications WHERE id = ? AND shelter_id = ?', id, shelterId(req))
    : undefined
  if (!id || !application) throw notFound('Solicitud no encontrada')
  return { id, application }
}

shelterRouter.post(
  '/applications/:id/approve',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const { id, application } = requireApplication(req)
    if (!['submitted', 'reviewing', 'interview'].includes(String(application.status))) {
      throw new HttpError(409, 'Esta solicitud ya fue resuelta')
    }
    transaction(() => {
      run("UPDATE adoption_applications SET status = 'approved', updated_at = datetime('now') WHERE id = ?", id)
      run("UPDATE animals SET status = 'in_process' WHERE id = ?", application.animal_id)
      run('UPDATE adoption_posts SET available = 0, updated_at = datetime(\'now\') WHERE animal_id = ?', application.animal_id)
      notify(Number(application.applicant_id), 'Solicitud aprobada',
        'Tu solicitud de adopción fue aprobada. Coordina la entrega con el refugio.', 'adoption', '/cliente/adopciones')
    })
    res.json({ ok: true })
  }),
)

shelterRouter.post(
  '/applications/:id/reject',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const { id, application } = requireApplication(req)
    if (['approved', 'finalized', 'rejected'].includes(String(application.status))) {
      throw new HttpError(409, 'Esta solicitud ya fue resuelta')
    }
    run("UPDATE adoption_applications SET status = 'rejected', updated_at = datetime('now') WHERE id = ?", id)
    notify(Number(application.applicant_id), 'Solicitud rechazada',
      'El refugio no pudo continuar con tu solicitud de adopción.', 'adoption', '/cliente/adopciones')
    res.json({ ok: true })
  }),
)

shelterRouter.post(
  '/applications/:id/finalize',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const { id, application } = requireApplication(req)
    if (application.status !== 'approved') throw new HttpError(409, 'La solicitud debe estar aprobada para formalizarse')
    const data = body(z.object({
      delivered_at: z.string().optional().nullable(),
      notes: z.string().trim().optional().nullable(),
    }), req)
    const adoptionId = transaction(() => {
      const adoptionId = Number(run(
        `INSERT INTO adoptions (application_id, animal_id, adopter_id, shelter_id, delivered_at, notes)
         VALUES (?, ?, ?, ?, ?, ?)`,
        id, application.animal_id, application.applicant_id, application.shelter_id,
        data.delivered_at ?? new Date().toISOString().slice(0, 10), data.notes ?? null,
      ).lastInsertRowid)
      run("UPDATE adoption_applications SET status = 'finalized', updated_at = datetime('now') WHERE id = ?", id)
      run("UPDATE animals SET status = 'adopted' WHERE id = ?", application.animal_id)
      run('UPDATE adoption_posts SET available = 0, updated_at = datetime(\'now\') WHERE animal_id = ?', application.animal_id)
      notify(Number(application.applicant_id), '¡Adopción formalizada!',
        'La adopción fue formalizada. ¡Gracias por darle un hogar!', 'adoption', '/cliente/adopciones')
      return adoptionId
    })
    res.status(201).json({ id: adoptionId })
  }),
)

shelterRouter.get(
  '/interviews',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const sid = shelterId(req)
    res.json(all(
      `SELECT i.*, aa.status AS application_status, cp.name AS applicant_name, a.name AS animal_name
       FROM interviews i
       JOIN adoption_applications aa ON aa.id = i.application_id
       JOIN client_profiles cp ON cp.user_id = aa.applicant_id
       JOIN animals a ON a.id = aa.animal_id
       WHERE aa.shelter_id = ? ORDER BY i.scheduled_at DESC`, sid,
    ))
  }),
)

shelterRouter.post(
  '/interviews',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const data = body(z.object({
      applicationId: z.number().int().positive(),
      scheduled_at: z.string().min(1),
      notes: z.string().trim().optional().nullable(),
      outcome: z.string().trim().optional().nullable(),
    }), req)
    const app = one('SELECT * FROM adoption_applications WHERE id = ? AND shelter_id = ?', data.applicationId, shelterId(req))
    if (!app) throw notFound('Solicitud no encontrada')
    const id = Number(run(
      'INSERT INTO interviews (application_id, scheduled_at, notes, outcome) VALUES (?, ?, ?, ?)',
      data.applicationId, data.scheduled_at, data.notes ?? null, data.outcome ?? 'Pendiente',
    ).lastInsertRowid)
    run("UPDATE adoption_applications SET status = 'interview', updated_at = datetime('now') WHERE id = ?", data.applicationId)
    notify(Number(app.applicant_id), 'Entrevista programada',
      `Se programó una entrevista para el ${data.scheduled_at}.`, 'adoption', '/cliente/adopciones')
    res.status(201).json({ id })
  }),
)

shelterRouter.patch(
  '/interviews/:id',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    const interview = id ? one(
      `SELECT i.* FROM interviews i JOIN adoption_applications aa ON aa.id = i.application_id
       WHERE i.id = ? AND aa.shelter_id = ?`, id, shelterId(req),
    ) : undefined
    if (!interview) throw notFound('Entrevista no encontrada')
    const data = body(z.object({
      scheduled_at: z.string().min(1).optional(),
      notes: z.string().trim().nullable().optional(),
      outcome: z.string().trim().nullable().optional(),
    }), req)
    const fields = Object.entries(data)
    if (fields.length) {
      run(`UPDATE interviews SET ${fields.map(([key]) => `${key} = ?`).join(', ')} WHERE id = ?`,
        ...fields.map(([, value]) => value ?? null), id)
    }
    res.json({ ok: true })
  }),
)

shelterRouter.get(
  '/evaluations',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    res.json(all(
      `SELECT e.*, cp.name AS applicant_name, a.name AS animal_name
       FROM evaluations e
       JOIN adoption_applications aa ON aa.id = e.application_id
       JOIN client_profiles cp ON cp.user_id = aa.applicant_id
       JOIN animals a ON a.id = aa.animal_id
       WHERE aa.shelter_id = ? ORDER BY e.created_at DESC`, shelterId(req),
    ))
  }),
)

shelterRouter.post(
  '/evaluations',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const data = body(z.object({
      applicationId: z.number().int().positive(),
      score: z.number().int().min(0).max(100),
      result: z.enum(['favorable', 'desfavorable', 'pendiente']),
      notes: z.string().trim().optional().nullable(),
    }), req)
    const app = one('SELECT * FROM adoption_applications WHERE id = ? AND shelter_id = ?', data.applicationId, shelterId(req))
    if (!app) throw notFound('Solicitud no encontrada')
    const id = Number(run(
      'INSERT INTO evaluations (application_id, score, result, notes) VALUES (?, ?, ?, ?)',
      data.applicationId, data.score, data.result, data.notes ?? null,
    ).lastInsertRowid)
    res.status(201).json({ id })
  }),
)

shelterRouter.get(
  '/adoptions',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    res.json(all(
      `SELECT ad.*, a.name AS animal_name, a.species AS animal_species, a.photos AS animal_photos,
              cp.name AS adopter_name, cp.phone AS adopter_phone,
              (SELECT COUNT(*) FROM followups f WHERE f.adoption_id = ad.id) AS followups_count
       FROM adoptions ad
       JOIN animals a ON a.id = ad.animal_id
       JOIN client_profiles cp ON cp.user_id = ad.adopter_id
       WHERE ad.shelter_id = ? ORDER BY ad.created_at DESC`, shelterId(req),
    ).map((row) => ({ ...row, animal_photos: parseList(row.animal_photos) })))
  }),
)

shelterRouter.get(
  '/adoptions/:id',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    const adoption = id ? one(
      `SELECT ad.*, a.name AS animal_name, cp.name AS adopter_name
       FROM adoptions ad JOIN animals a ON a.id = ad.animal_id
       JOIN client_profiles cp ON cp.user_id = ad.adopter_id
       WHERE ad.id = ? AND ad.shelter_id = ?`, id, shelterId(req),
    ) : undefined
    if (!adoption) throw notFound('Adopción no encontrada')
    res.json({
      ...adoption,
      followups: all('SELECT * FROM followups WHERE adoption_id = ? ORDER BY visit_date DESC', id),
    })
  }),
)

shelterRouter.post(
  '/adoptions/:id/followups',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    if (!id || !one('SELECT id FROM adoptions WHERE id = ? AND shelter_id = ?', id, shelterId(req))) {
      throw notFound('Adopción no encontrada')
    }
    const data = body(z.object({
      visit_date: z.string().min(1),
      wellbeing: z.enum(['excelente', 'bueno', 'regular', 'preocupante']),
      notes: z.string().trim().optional().nullable(),
    }), req)
    const followupId = Number(run(
      'INSERT INTO followups (adoption_id, visit_date, wellbeing, notes) VALUES (?, ?, ?, ?)',
      id, data.visit_date, data.wellbeing, data.notes ?? null,
    ).lastInsertRowid)
    const adoption = one('SELECT adopter_id, animal_id FROM adoptions WHERE id = ?', id)
    if (adoption) {
      const animal = one('SELECT name FROM animals WHERE id = ?', adoption.animal_id)
      notify(Number(adoption.adopter_id), 'Actualización de seguimiento',
        `El refugio registró una actualización sobre ${animal?.name ?? 'tu mascota adoptada'}.`, 'adoption', '/cliente/adopciones')
    }
    res.status(201).json({ id: followupId })
  }),
)

shelterRouter.get(
  '/stats',
  verifiedOnly,
  asyncHandler((req: AuthedRequest, res) => {
    const sid = shelterId(req)
    const value = (sql: string, ...params: unknown[]): number => Number(one(sql, ...params)?.total ?? 0)
    res.json({
      animals: value('SELECT COUNT(*) AS total FROM animals WHERE shelter_id = ?', sid),
      available: value("SELECT COUNT(*) AS total FROM animals WHERE shelter_id = ? AND status = 'available'", sid),
      inProcess: value("SELECT COUNT(*) AS total FROM animals WHERE shelter_id = ? AND status = 'in_process'", sid),
      adopted: value("SELECT COUNT(*) AS total FROM animals WHERE shelter_id = ? AND status = 'adopted'", sid),
      applications: value('SELECT COUNT(*) AS total FROM adoption_applications WHERE shelter_id = ?', sid),
      pendingApplications: value("SELECT COUNT(*) AS total FROM adoption_applications WHERE shelter_id = ? AND status IN ('submitted', 'reviewing', 'interview')", sid),
      adoptions: value('SELECT COUNT(*) AS total FROM adoptions WHERE shelter_id = ?', sid),
    })
  }),
)
