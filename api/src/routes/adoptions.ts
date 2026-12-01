import { Router } from 'express'
import { z } from 'zod'
import { currentUserId, requireAuth } from '../auth.js'
import { all, one, run, transaction } from '../db.js'
import { HttpError, asyncHandler, notFound } from '../http.js'
import type { AuthedRequest } from '../types.js'
import { notify } from '../utils.js'
import { body, queryInt } from '../validate.js'

export const adoptionsRouter = Router()
adoptionsRouter.use(requireAuth)

function applicationDetails(id: number, userId?: number): Record<string, unknown> | undefined {
  const row = one(
    `SELECT aa.*, a.name AS animal_name, a.species AS animal_species, a.photos AS animal_photos,
            p.title AS post_title, s.name AS shelter_name, s.city AS shelter_city,
            cp.name AS applicant_name, cp.phone AS applicant_phone,
            (SELECT ad.id FROM adoptions ad WHERE ad.application_id = aa.id) AS adoption_id
     FROM adoption_applications aa
     JOIN animals a ON a.id = aa.animal_id
     JOIN adoption_posts p ON p.id = aa.post_id
     JOIN shelters s ON s.id = aa.shelter_id
     JOIN client_profiles cp ON cp.user_id = aa.applicant_id
     WHERE aa.id = ? ${userId !== undefined ? 'AND aa.applicant_id = ?' : ''}`,
    ...(userId !== undefined ? [id, userId] : [id]),
  )
  if (!row) return undefined
  return {
    ...row,
    animal_photos: JSON.parse(String(row.animal_photos ?? '[]')),
    interviews: all('SELECT * FROM interviews WHERE application_id = ? ORDER BY scheduled_at DESC', id),
    evaluations: all('SELECT * FROM evaluations WHERE application_id = ? ORDER BY created_at DESC', id),
    adoption: row.adoption_id
      ? all('SELECT * FROM adoptions WHERE application_id = ?', id)[0]
      : null,
  }
}

adoptionsRouter.get(
  '/mine',
  asyncHandler((req: AuthedRequest, res) => {
    const rows = all(
      `SELECT aa.*, a.name AS animal_name, a.species AS animal_species, a.photos AS animal_photos,
              s.name AS shelter_name, s.city AS shelter_city,
              (SELECT ad.id FROM adoptions ad WHERE ad.application_id = aa.id) AS adoption_id
       FROM adoption_applications aa
       JOIN animals a ON a.id = aa.animal_id
       JOIN shelters s ON s.id = aa.shelter_id
       WHERE aa.applicant_id = ? ORDER BY aa.created_at DESC`,
      currentUserId(req),
    )
    res.json(rows.map((row) => ({ ...row, animal_photos: JSON.parse(String(row.animal_photos ?? '[]')) })))
  }),
)

adoptionsRouter.post(
  '/',
  asyncHandler((req: AuthedRequest, res) => {
    const data = body(z.object({
      postId: z.number().int().positive(),
      message: z.string().trim().max(1000).optional(),
      experience: z.string().trim().max(500).optional(),
      housing: z.string().trim().max(500).optional(),
    }), req)
    const userId = currentUserId(req)
    if (req.user!.role !== 'client') throw new HttpError(403, 'Solo los clientes pueden solicitar adopciones')
    const post = one(
      `SELECT p.*, a.status AS animal_status, s.user_id AS shelter_user_id
       FROM adoption_posts p JOIN animals a ON a.id = p.animal_id
       JOIN shelters s ON s.id = p.shelter_id
       WHERE p.id = ?`, data.postId,
    )
    if (!post || !post.available || post.animal_status !== 'available') {
      throw new HttpError(409, 'Este animal ya no está disponible para adopción')
    }
    const existing = one('SELECT id FROM adoption_applications WHERE post_id = ? AND applicant_id = ?', data.postId, userId)
    if (existing) throw new HttpError(409, 'Ya enviaste una solicitud para este animal')

    const id = transaction(() => {
      const applicationId = Number(run(
        `INSERT INTO adoption_applications (post_id, animal_id, applicant_id, shelter_id, message, experience, housing)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        data.postId, post.animal_id, userId, post.shelter_id,
        data.message ?? null, data.experience ?? null, data.housing ?? null,
      ).lastInsertRowid)
      notify(Number(post.shelter_user_id), 'Nueva solicitud de adopción',
        `Hay una nueva solicitud para ${post.title}.`, 'adoption', '/refugio/solicitudes')
      notify(userId, 'Solicitud enviada', `Tu solicitud para adoptar fue enviada. El refugio la revisará pronto.`, 'adoption', '/cliente/adopciones')
      return applicationId
    })
    res.status(201).json({ id })
  }),
)

adoptionsRouter.get(
  '/mine/adoptions',
  asyncHandler((req: AuthedRequest, res) => {
    res.json(all(
      `SELECT ad.*, a.name AS animal_name, a.species AS animal_species, a.photos AS animal_photos,
              s.name AS shelter_name, s.city AS shelter_city
       FROM adoptions ad JOIN animals a ON a.id = ad.animal_id
       JOIN shelters s ON s.id = ad.shelter_id
       WHERE ad.adopter_id = ? ORDER BY ad.created_at DESC`,
      currentUserId(req),
    ).map((row) => ({
      ...row,
      animal_photos: JSON.parse(String(row.animal_photos ?? '[]')),
      followups: all('SELECT * FROM followups WHERE adoption_id = ? ORDER BY visit_date DESC', row.id),
    })))
  }),
)

adoptionsRouter.get(
  '/:id',
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    const application = id ? applicationDetails(id, currentUserId(req)) : undefined
    if (!application) throw notFound('Solicitud no encontrada')
    res.json(application)
  }),
)

adoptionsRouter.delete(
  '/:id',
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    const application = id
      ? one('SELECT * FROM adoption_applications WHERE id = ? AND applicant_id = ?', id, currentUserId(req))
      : undefined
    if (!application) throw notFound('Solicitud no encontrada')
    if (!['submitted', 'reviewing'].includes(String(application.status))) {
      throw new HttpError(409, 'El proceso ya está en una etapa que no permite retirar la solicitud')
    }
    run('DELETE FROM adoption_applications WHERE id = ?', id)
    res.json({ ok: true })
  }),
)
