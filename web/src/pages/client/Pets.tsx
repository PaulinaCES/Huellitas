import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, FileText, PawPrint, Plus, Trash2 } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, EmptyState, Field, Modal, PageHeader } from '../../components/ui'

const empty = { name: '', species: 'dog', breed: '', sex: 'unknown', birth_date: '', photo_url: '', notes: '' }

export default function Pets() {
  const { data: pets, loading, reload } = useApiData<AnyRecord[]>('/client/pets')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<number | null>(null)
  const [form, setForm] = useState({ ...empty })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function openModal(pet?: AnyRecord) {
    setEditing(pet?.id ?? null)
    setForm(pet ? {
      name: pet.name, species: pet.species, breed: pet.breed ?? '', sex: pet.sex ?? 'unknown',
      birth_date: pet.birth_date ?? '', photo_url: pet.photo_url ?? '', notes: pet.notes ?? '',
    } : { ...empty })
    setError('')
    setOpen(true)
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const payload = {
        ...form,
        breed: form.breed || null,
        birth_date: form.birth_date || null,
        photo_url: form.photo_url || null,
        notes: form.notes || null,
      }
      if (editing) await api(`/client/pets/${editing}`, { method: 'PATCH', body: payload })
      else await api('/client/pets', { method: 'POST', body: payload })
      reload()
      setOpen(false)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  async function remove(id: number) {
    if (!window.confirm('¿Eliminar esta mascota y su historial médico?')) return
    await api(`/client/pets/${id}`, { method: 'DELETE' })
    reload()
  }

  return (
    <>
      <PageHeader title="Mis mascotas" description="Administra su información y consulta sus expedientes de salud."
        action={<Button onClick={() => openModal()} className="gap-2"><Plus size={17} /> Agregar mascota</Button>} />
      {loading ? <Card className="p-10 text-center text-slate-500">Cargando…</Card> : !pets?.length ? (
        <Card><EmptyState title="Aún no registras mascotas" description="Agrega a tus compañeros para llevar su expediente digital y reservar citas." action={<Button onClick={() => openModal()}>Agregar mascota</Button>} /></Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {pets.map((pet) => (
            <Card key={pet.id} className="overflow-hidden">
              <div className="relative h-40 bg-gradient-to-br from-brand-100 to-brand-50">
                {pet.photo_url ? <img src={pet.photo_url} alt={pet.name} className="size-full object-cover" /> : <div className="grid size-full place-items-center text-brand-300"><PawPrint size={52} /></div>}
                <span className="absolute right-3 top-3"><Badge value={pet.species} /></span>
              </div>
              <div className="p-5">
                <h2 className="font-display text-lg font-bold text-slate-900">{pet.name}</h2>
                <p className="mt-1 text-sm text-slate-500">{pet.breed || 'Sin raza'} · {pet.sex === 'female' ? 'Hembra' : pet.sex === 'male' ? 'Macho' : 'Sin especificar'}</p>
                <div className="mt-4 flex gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1.5"><FileText size={14} /> {pet.records_count} registros</span>
                  <span className="flex items-center gap-1.5"><CalendarDays size={14} /> {pet.appointments_count} citas</span>
                </div>
                <div className="mt-5 flex gap-2">
                  <Link to={`/cliente/mascotas/${pet.id}`} className="flex-1 rounded-xl bg-brand-50 px-3 py-2 text-center text-sm font-semibold text-brand-700 hover:bg-brand-100">Ver expediente</Link>
                  <Button variant="outline" size="sm" onClick={() => openModal(pet)}>Editar</Button>
                  <Button variant="ghost" size="sm" onClick={() => remove(pet.id)} title="Eliminar"><Trash2 size={16} className="text-rose-500" /></Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Editar mascota' : 'Agregar mascota'}
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} loading={saving}>Guardar</Button></>}>
        <form onSubmit={save} className="space-y-4">
          {error && <Alert type="error">{error}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre" required><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
            <Field label="Especie">
              <select className="input" value={form.species} onChange={(e) => setForm({ ...form, species: e.target.value })}>
                <option value="dog">Perro</option><option value="cat">Gato</option><option value="other">Otro</option>
              </select>
            </Field>
            <Field label="Raza"><input className="input" value={form.breed} onChange={(e) => setForm({ ...form, breed: e.target.value })} /></Field>
            <Field label="Sexo">
              <select className="input" value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value })}>
                <option value="unknown">Sin especificar</option><option value="female">Hembra</option><option value="male">Macho</option>
              </select>
            </Field>
            <Field label="Fecha de nacimiento"><input type="date" className="input" value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} /></Field>
            <Field label="URL de fotografía"><input className="input" value={form.photo_url} onChange={(e) => setForm({ ...form, photo_url: e.target.value })} placeholder="https://…" /></Field>
          </div>
          <Field label="Notas"><textarea className="input min-h-20" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <button type="submit" className="hidden" />
        </form>
      </Modal>
    </>
  )
}
