import { useState } from 'react'
import type { FormEvent } from 'react'
import { MapPin, Plus, Trash2 } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { date, today } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, EmptyState, Field, Modal, PageHeader } from '../../components/ui'

const empty = { name: '', species: 'dog', description: '', last_seen_at: today(), city: '', contact_phone: '', photo_url: '', status: 'lost' }

export default function ClientLostPets() {
  const { data: reports, loading, reload } = useApiData<AnyRecord[]>('/client/lost-pets')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<number | null>(null)
  const [form, setForm] = useState({ ...empty })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function openModal(report?: AnyRecord) {
    setEditing(report?.id ?? null)
    setForm(report ? {
      name: report.name, species: report.species, description: report.description ?? '',
      last_seen_at: report.last_seen_at?.slice(0, 10) ?? today(), city: report.city ?? '',
      contact_phone: report.contact_phone ?? '', photo_url: report.photo_url ?? '', status: report.status,
    } : { ...empty })
    setError('')
    setOpen(true)
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const payload = { ...form, description: form.description || null, city: form.city || null, contact_phone: form.contact_phone || null, photo_url: form.photo_url || null }
      if (editing) await api(`/client/lost-pets/${editing}`, { method: 'PATCH', body: payload })
      else await api('/client/lost-pets', { method: 'POST', body: payload })
      reload()
      setOpen(false)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  async function updateStatus(id: number, status: string) {
    await api(`/client/lost-pets/${id}`, { method: 'PATCH', body: { status } })
    reload()
  }

  async function remove(id: number) {
    if (!window.confirm('¿Eliminar este reporte?')) return
    await api(`/client/lost-pets/${id}`, { method: 'DELETE' })
    reload()
  }

  return (
    <>
      <PageHeader title="Mascotas perdidas" description="Publica y administra reportes de mascotas extraviadas o encontradas."
        action={<Button onClick={() => openModal()} className="gap-2"><Plus size={17} /> Nuevo reporte</Button>} />
      {loading ? <Card className="p-10 text-center text-slate-500">Cargando…</Card> : !reports?.length ? (
        <Card><EmptyState icon={<MapPin size={26} />} title="No tienes reportes" description="Si perdiste o encontraste una mascota, publica un reporte para pedir ayuda." action={<Button onClick={() => openModal()}>Crear reporte</Button>} /></Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {reports.map((report) => (
            <Card key={report.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">{report.name}</h2>
                  <p className="mt-1 text-xs text-slate-500">{date(report.last_seen_at)} · {report.city || 'Sin ciudad'}</p>
                </div>
                <Badge value={report.status} />
              </div>
              <p className="mt-3 text-sm text-slate-600">{report.description || 'Sin descripción'}</p>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                <select className="input w-auto py-1.5 text-xs" value={report.status} onChange={(e) => updateStatus(report.id, e.target.value)}>
                  <option value="lost">Perdido</option><option value="found">Encontrado</option><option value="closed">Cerrado</option>
                </select>
                <Button size="sm" variant="outline" onClick={() => openModal(report)}>Editar</Button>
                <Button size="sm" variant="ghost" onClick={() => remove(report.id)}><Trash2 size={15} className="text-rose-500" /></Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Reportar mascota"
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} loading={saving}>Publicar reporte</Button></>}>
        <form onSubmit={save} className="space-y-4">
          {error && <Alert type="error">{error}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre de la mascota" required><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
            <Field label="Especie">
              <select className="input" value={form.species} onChange={(e) => setForm({ ...form, species: e.target.value })}>
                <option value="dog">Perro</option><option value="cat">Gato</option><option value="other">Otro</option>
              </select>
            </Field>
            <Field label="Fecha en que se vio por última vez" required><input type="date" className="input" value={form.last_seen_at} onChange={(e) => setForm({ ...form, last_seen_at: e.target.value })} required /></Field>
            <Field label="Ciudad"><input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
            <Field label="Teléfono de contacto"><input className="input" value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} /></Field>
            <Field label="URL de fotografía"><input className="input" value={form.photo_url} onChange={(e) => setForm({ ...form, photo_url: e.target.value })} /></Field>
          </div>
          <Field label="Descripción"><textarea className="input min-h-20" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Características, señas particulares, colonia…" /></Field>
          <button type="submit" className="hidden" />
        </form>
      </Modal>
    </>
  )
}
