import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { date } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { ROLE_LABELS } from '../../lib/types'
import type { Role } from '../../lib/types'
import { Alert, Badge, Button, Card, PageHeader, SearchBar, Table, Tabs } from '../../components/ui'

export default function AdminUsers() {
  const [role, setRole] = useState('')
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const query = new URLSearchParams()
  if (role) query.set('role', role)
  if (search) query.set('search', search)
  const { data: users, loading, reload } = useApiData<AnyRecord[]>(`/admin/users?${query.toString()}`)

  async function changeStatus(id: number, status: 'active' | 'suspended') {
    if (status === 'suspended' && !window.confirm('¿Suspender esta cuenta? El usuario no podrá iniciar sesión.')) return
    setError('')
    try {
      await api(`/admin/users/${id}/status`, { method: 'PATCH', body: { status } })
      reload()
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <>
      <PageHeader title="Usuarios" description="Administra las cuentas registradas y sus estados." />
      {error && <div className="mb-4"><Alert type="error">{error}</Alert></div>}
      <Tabs active={role} onChange={setRole} items={[
        { id: '', label: 'Todos' },
        ...Object.entries(ROLE_LABELS).map(([id, label]) => ({ id, label })),
      ]} />
      <div className="mb-5"><SearchBar value={search} onChange={setSearch} placeholder="Buscar por nombre o correo" /></div>
      {loading ? <Card className="p-10 text-center text-slate-500">Cargando…</Card> : (
        <Table rows={users ?? []} columns={[
          { key: 'id', label: 'ID', render: (row) => <span className="font-semibold text-slate-500">#{row.id}</span> },
          { key: 'name', label: 'Usuario', render: (row) => <div><p className="font-semibold text-slate-800">{row.name}</p><p className="text-xs text-slate-500">{row.email}</p></div> },
          { key: 'role', label: 'Perfil', render: (row) => <span className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-brand-600" /> {ROLE_LABELS[row.role as Role] ?? row.role}</span> },
          { key: 'verification', label: 'Verificación', render: (row) => row.clinic_status ? <Badge value={row.clinic_status} /> : row.shelter_status ? <Badge value={row.shelter_status} /> : <span className="text-slate-400">—</span> },
          { key: 'created', label: 'Registro', render: (row) => <span className="text-xs">{date(row.created_at)}</span> },
          { key: 'status', label: 'Estado', render: (row) => <Badge value={row.status} /> },
          { key: 'action', label: 'Acción', render: (row) => row.role === 'admin' ? <span className="text-xs text-slate-400">Proteger</span> : (
            <Button size="sm" variant={row.status === 'active' ? 'outline' : 'secondary'} onClick={() => changeStatus(row.id, row.status === 'active' ? 'suspended' : 'active')}>
              {row.status === 'active' ? 'Suspender' : 'Reactivar'}
            </Button>
          ) },
        ]} empty="No hay usuarios con esos filtros." />
      )}
    </>
  )
}
