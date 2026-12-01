import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Bell, CheckCheck, User } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { dateTime } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, Field, PageHeader, SectionTitle } from '../../components/ui'
import { Avatar } from '../../components/Avatar'

export default function Profile() {
  const { user, profile, refresh } = useAuth()
  const notifications = useApiData<AnyRecord[]>('/client/notifications')
  const [form, setForm] = useState({ name: '', phone: '', city: '', address: '', about: '', avatar_url: '' })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (profile) setForm({
      name: profile.name ?? '', phone: profile.phone ?? '', city: profile.city ?? '',
      address: profile.address ?? '', about: profile.about ?? '', avatar_url: profile.avatar_url ?? '',
    })
  }, [profile])

  async function save(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')
    try {
      await api('/auth/me', { method: 'PATCH', body: form })
      await refresh()
      setMessage('Tus datos se guardaron correctamente.')
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  async function markRead(id: number) {
    await api(`/client/notifications/${id}/read`, { method: 'PATCH' })
    notifications.reload()
  }

  async function markAll() {
    await api('/client/notifications/read-all', { method: 'PATCH' })
    notifications.reload()
  }

  return (
    <>
      <PageHeader title="Mi perfil" description="Administra tus datos personales y revisa tus notificaciones." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <SectionTitle title="Datos personales" />
          <form onSubmit={save} className="space-y-4">
            {message && <Alert type="success">{message}</Alert>}
            {error && <Alert type="error">{error}</Alert>}
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4">
              <Avatar size="lg" editable />
              <div><p className="font-bold text-slate-800">{user?.name}</p><p className="text-xs text-slate-500">{user?.email}</p></div>
            </div>
            <Field label="Nombre completo"><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Teléfono"><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
              <Field label="Ciudad"><input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
            </div>
            <Field label="Dirección"><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
            <Field label="URL de avatar"><input className="input" value={form.avatar_url} onChange={(e) => setForm({ ...form, avatar_url: e.target.value })} placeholder="https://…" /></Field>
            <Field label="Sobre mí"><textarea className="input min-h-20" value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} /></Field>
            <Button type="submit" loading={saving} className="gap-2"><User size={16} /> Guardar cambios</Button>
          </form>
        </Card>
        <Card className="p-6">
          <SectionTitle title="Notificaciones" action={<Button size="sm" variant="outline" onClick={markAll} className="gap-1.5"><CheckCheck size={15} /> Marcar todas como leídas</Button>} />
          <div className="space-y-3">
            {(notifications.data ?? []).map((item) => (
              <button key={item.id} onClick={() => markRead(item.id)} className={`w-full rounded-xl border p-4 text-left transition ${item.is_read ? 'border-slate-100 bg-white' : 'border-brand-100 bg-brand-50/50 hover:bg-brand-50'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-bold text-slate-800"><Bell size={15} className="text-brand-600" /> {item.title}</span>
                  {!item.is_read && <span className="size-2 rounded-full bg-brand-500" />}
                </div>
                <p className="mt-1.5 text-sm text-slate-600">{item.message}</p>
                <div className="mt-2 flex items-center gap-2"><Badge value={item.type} fallback={item.type} /><span className="text-[11px] text-slate-400">{dateTime(item.created_at)}</span></div>
              </button>
            ))}
            {(notifications.data ?? []).length === 0 && <p className="py-8 text-center text-sm text-slate-500">No tienes notificaciones.</p>}
          </div>
        </Card>
      </div>
    </>
  )
}
