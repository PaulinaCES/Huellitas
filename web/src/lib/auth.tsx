import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { api } from './api'
import { HOME_BY_ROLE } from './types'
import type { AnyRecord, AuthUser } from './types'

type RegisterData = {
  role: 'client' | 'clinic' | 'shelter'
  email: string
  password: string
  name: string
  phone?: string
  description?: string
  address?: string
  city?: string
  state?: string
  documents?: string[]
}

type AuthContextValue = {
  user: AuthUser | null
  profile: AnyRecord | null
  loading: boolean
  login: (email: string, password: string) => Promise<AuthUser>
  register: (data: RegisterData) => Promise<AuthUser>
  logout: () => Promise<void>
  updateAvatar: (avatarUrl: string) => Promise<void>
  refresh: () => Promise<void>
  homePath: string
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [profile, setProfile] = useState<AnyRecord | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      const data = await api<{ user: AuthUser; profile: AnyRecord | null }>('/auth/me')
      setUser(data.user)
      setProfile(data.profile)
    } catch {
      setUser(null)
      setProfile(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const login = useCallback(async (email: string, password: string) => {
    const data = await api<{ user: AuthUser }>('/auth/login', { method: 'POST', body: { email, password } })
    setUser(data.user)
    await refresh()
    return data.user
  }, [refresh])

  const register = useCallback(async (data: RegisterData) => {
    const result = await api<{ user: AuthUser }>('/auth/register', { method: 'POST', body: data })
    setUser(result.user)
    await refresh()
    return result.user
  }, [refresh])

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined)
    setUser(null)
    setProfile(null)
  }, [])

  const updateAvatar = useCallback(async (avatarUrl: string) => {
    await api('/auth/avatar', { method: 'PATCH', body: { avatarUrl } })
    await refresh()
  }, [refresh])

  const value = useMemo<AuthContextValue>(() => ({
    user,
    profile,
    loading,
    login,
    register,
    logout,
    updateAvatar,
    refresh,
    homePath: user ? HOME_BY_ROLE[user.role] : '/',
  }), [user, profile, loading, login, register, logout, updateAvatar, refresh])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return context
}
