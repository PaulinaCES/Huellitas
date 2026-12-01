import { Router } from 'express'
import { requireRole } from '../auth.js'
import { one, run, transaction } from '../db.js'
import { asyncHandler, HttpError } from '../http.js'
import type { AuthedRequest } from '../types.js'
import { notify } from '../utils.js'
import { queryInt } from '../validate.js'

export const paymentsRouter = Router()

/**
 * Simulación de la confirmación del proveedor de pagos.
 * Un reembolso sólo se marca como completado cuando esta confirmación existe.
 * En producción este endpoint sería reemplazado por un webhook firmado.
 */
paymentsRouter.post(
  '/:id/confirm-refund',
  requireRole('clinic', 'admin'),
  asyncHandler((req: AuthedRequest, res) => {
    const id = queryInt(req.params.id)
    const payment = id ? one(
      `SELECT p.*, a.clinic_id, a.client_id, a.status AS appointment_status
       FROM payments p JOIN appointments a ON a.id = p.appointment_id WHERE p.id = ?`, id,
    ) : undefined
    if (!payment) throw new HttpError(404, 'Pago no encontrado')
    if (req.user!.role === 'clinic' && Number(payment.clinic_id) !== req.user!.clinicId) {
      throw new HttpError(403, 'Este pago no pertenece a tu clínica')
    }
    if (payment.status !== 'refund_pending') {
      throw new HttpError(409, 'El pago no tiene un reembolso pendiente de confirmación')
    }
    transaction(() => {
      run("UPDATE payments SET status = 'refunded', updated_at = datetime('now') WHERE id = ?", id)
      run("UPDATE appointments SET status = 'refunded', payment_status = 'refunded' WHERE id = ?", payment.appointment_id)
      notify(Number(payment.client_id), 'Reembolso completado',
        'El proveedor confirmó tu reembolso. Ya puedes consultarlo en tu historial de pagos.',
        'payment', '/cliente/pagos')
    })
    res.json({ ok: true, status: 'refunded' })
  }),
)
