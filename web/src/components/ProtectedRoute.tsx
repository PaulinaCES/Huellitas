import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { HOME_BY_ROLE } from '../lib/types'
import type { Role } from '../lib/types'
import { DashboardLayout } from './Layout'
import { Loading } from './ui'

export function ProtectedRoute({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="min-h-screen"><Loading label="Preparando tu espacio…" /></div>
  if (!user) return <Navigate to="/ingresar" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to={HOME_BY_ROLE[user.role]} replace />
  return <DashboardLayout>{children}</DashboardLayout>
}
