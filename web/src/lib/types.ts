export type Role = 'client' | 'clinic' | 'shelter' | 'admin'

export type AnyRecord = Record<string, any>

export interface AuthUser {
  id: number
  email: string
  role: Role
  status: 'active' | 'suspended'
  name: string
  avatarUrl?: string | null
  clinicId?: number
  shelterId?: number
  verified: boolean
}

export const ROLE_LABELS: Record<Role, string> = {
  client: 'Cliente',
  clinic: 'Clínica veterinaria',
  shelter: 'Refugio',
  admin: 'Administrador general',
}

export const HOME_BY_ROLE: Record<Role, string> = {
  client: '/cliente',
  clinic: '/clinica',
  shelter: '/refugio',
  admin: '/admin',
}

export const STATUS_LABELS: Record<string, string> = {
  pending_payment: 'Pendiente de pago',
  pending_acceptance: 'Pendiente de aceptación',
  confirmed: 'Confirmada',
  rejected: 'Rechazada',
  refund_pending: 'Reembolso pendiente',
  refunded: 'Reembolsada',
  completed: 'Completada',
  cancelled: 'Cancelada',
  payment_failed: 'Pago fallido',
  submitted: 'Enviada',
  reviewing: 'En revisión',
  interview: 'En entrevista',
  approved: 'Aprobada',
  finalized: 'Finalizada',
  pending: 'Pendiente',
  approved_verification: 'Verificada',
  succeeded: 'Exitoso',
  failed: 'Fallido',
  active: 'Activa',
  suspended: 'Suspendida',
  available: 'Disponible',
  in_process: 'En proceso',
  adopted: 'Adoptado',
  withdrawn: 'Retirado',
  lost: 'Perdido',
  found: 'Encontrado',
  closed: 'Cerrado',
  dog: 'Perro',
  cat: 'Gato',
  other: 'Otro',
  favorable: 'Favorable',
  desfavorable: 'Desfavorable',
  excelente: 'Excelente',
  bueno: 'Bueno',
  regular: 'Regular',
  preocupante: 'Preocupante',
}

export const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

export const SPECIES_LABELS: Record<string, string> = { dog: 'Perro', cat: 'Gato', other: 'Otro' }
