import type { Request } from 'express'

export type Role = 'client' | 'clinic' | 'shelter' | 'admin'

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

export interface AuthedRequest extends Request {
  user?: AuthUser
}

export const ROLES: Role[] = ['client', 'clinic', 'shelter', 'admin']
