import { useState } from 'react'
import type { FormEvent } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { money } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, EmptyState, Field, Modal, PageHeader, SectionTitle } from '../../components/ui'

const empty = { name: '', description: '', price: 0, active: true }

export default function ClinicServices() {
  const { data: services, loading, reload } = useApiData<AnyRecord[]>('/clinic/services')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<number | null>(null)
  const [form, setForm] = useState({ ...empty })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function openModal(service?: AnyRecord) {
    setEditing(service?.id ?? null)
    setForm(service ? { name: service.name, description: service.description ?? '', price: Number(service.price), active: Boolean(service.active) } : { ...empty })
    setError('')
    setOpen(true)
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const payload = { ...form, description: form.description || null }
      if (editing) await api(`/clinic/services/${editing}`, { method: 'PATCH', body: payload })
      else await api('/clinic/services', { method: 'POST', body: payload })
      reload()
      setOpen(false)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  async function remove(id: number) {
    if (!window.confirm('¿Eliminar este servicio? Si tiene citas asociadas se desactivará en lugar de eliminarse.')) return
    await api(`/clinic/services/${id}`, { method: 'DELETE' })
    reload()
  }

  async function toggle(service: AnyRecord) {
    await api(`/clinic/services/${service.id}`, { method: 'PATCH', body: { active: !service.active } })
    reload()
  }

  return (
    <>
      <PageHeader title="Mis servicios y precios" description="Crea servicios veterinarios y establece sus precios."
        action={<Button onClick={() => openModal()} className="gap-2"><Plus size={17} /> Nuevo servicio</Button>} />
      {loading ? <Card className="p-10 text-center text-slate-500">Cargando…</Card> : !services?.length ? (
        <Card><EmptyState title="No tienes servicios" description="Agrega tu primer servicio para que los clientes puedan reservarlo." action={<Button onClick={() => openModal()}>Agregar servicio</Button>} /></Card>
      ) : (
        <Card className="p-6">
          <SectionTitle title={`${services.length} servicios registrados`} description="Los precios se muestran a los clientes al reservar." />
          <div className="divide-y divide-slate-100">
            {services.map((service) => (
              <div key={service.id} className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
                <div className="min-w-56 flex-1">
                  <div className="flex items-center gap-2"><h3 className="font-bold text-slate-800">{service.name}</h3><Badge value={service.active ? 'active' : 'cancelled'} fallback={service.active ? 'Activo' : 'Inactivo'} /></div>
                  <p className="mt-1 text-sm text-slate-500">{service.description || 'Sin descripción'}</p>
                </div>
                <span className="font-display text-lg font-bold text-brand-700">{money(service.price)}</span>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => toggle(service)}>{service.active ? 'Desactivar' : 'Activar'}</Button>
                  <Button variant="outline" size="sm" onClick={() => openModal(service)}><Pencil size={15} /></Button>
                  <Button variant="ghost" size="sm" onClick={() => remove(service.id)}><Trash2 size={15} className="text-rose-500" /></Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Editar servicio' : 'Nuevo servicio'}
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} loading={saving}>Guardar</Button></>}>
        <form onSubmit={save} className="space-y-4">
          {error && <Alert type="error">{error}</Alert>}
          <Field label="Nombre del servicio" required><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
          <Field label="Descripción"><textarea className="input min-h-20" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <Field label="Precio (MXN)" required><input type="number" min={0} step={0.01} className="input" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} required /></Field>
          <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Servicio activo</label>
          <button type="submit" className="hidden" />
        </form>
      </Modal>
    </>
  )
}
