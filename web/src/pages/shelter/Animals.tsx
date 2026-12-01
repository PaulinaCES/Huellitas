import { useState } from 'react'
import type { FormEvent } from 'react'
import { PawPrint, Pencil, Plus, Trash2 } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { photoOrDefault } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, EmptyState, Field, ImageWithFallback, Modal, PageHeader, SearchBar } from '../../components/ui'

const empty = {
  name: '', species: 'dog', approximate_age: '', sex: 'unknown', health_status: '',
  description: '', photos: '', vaccines: '', treatments: '', status: 'available',
}
const FALLBACK = 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80'

const lines = (value: string) => value.split('\n').map((line) => line.trim()).filter(Boolean)

export default function ShelterAnimals() {
  const [search, setSearch] = useState('')
  const path = `/shelter/animals${search ? `?search=${encodeURIComponent(search)}` : ''}`
  const { data: animals, loading, reload } = useApiData<AnyRecord[]>(path)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<number | null>(null)
  const [form, setForm] = useState({ ...empty })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function openModal(animal?: AnyRecord) {
    setEditing(animal?.id ?? null)
    setForm(animal ? {
      name: animal.name, species: animal.species, approximate_age: animal.approximate_age ?? '',
      sex: animal.sex ?? 'unknown', health_status: animal.health_status ?? '', description: animal.description ?? '',
      photos: (animal.photos ?? []).join('\n'), vaccines: (animal.vaccines ?? []).join('\n'),
      treatments: (animal.treatments ?? []).join('\n'), status: animal.status,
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
        name: form.name, species: form.species, approximate_age: form.approximate_age || null,
        sex: form.sex, health_status: form.health_status || null, description: form.description || null,
        photos: lines(form.photos), vaccines: lines(form.vaccines), treatments: lines(form.treatments),
        status: form.status,
      }
      if (editing) await api(`/shelter/animals/${editing}`, { method: 'PATCH', body: payload })
      else await api('/shelter/animals', { method: 'POST', body: payload })
      reload()
      setOpen(false)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  async function remove(id: number) {
    if (!window.confirm('¿Eliminar este animal y su historial?')) return
    try {
      await api(`/shelter/animals/${id}`, { method: 'DELETE' })
      reload()
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <>
      <PageHeader title="Mis animales" description="Registra animales rescatados y lleva su historial de salud."
        action={<Button onClick={() => openModal()} className="gap-2"><Plus size={17} /> Nuevo animal</Button>} />
      {error && <div className="mb-4"><Alert type="error">{error}</Alert></div>}
      <div className="mb-5"><SearchBar value={search} onChange={setSearch} placeholder="Buscar por nombre o característica" /></div>
      {loading ? <Card className="p-10 text-center text-slate-500">Cargando…</Card> : !animals?.length ? (
        <Card><EmptyState icon={<PawPrint size={26} />} title="No hay animales registrados" description="Agrega el primer rescatado y prepáralo para adopción." action={<Button onClick={() => openModal()}>Agregar animal</Button>} /></Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {animals.map((animal) => (
            <Card key={animal.id} className="overflow-hidden">
              <div className="relative">
                <ImageWithFallback src={photoOrDefault(animal.photos, FALLBACK)} alt={animal.name} className="aspect-[4/3] w-full" />
                <span className="absolute left-3 top-3"><Badge value={animal.status} /></span>
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">{animal.name} <span className="text-sm font-medium text-slate-400">· {animal.approximate_age || 'Edad desconocida'}</span></h2>
                    <p className="mt-1 text-xs text-slate-500"><Badge value={animal.species} /> · {animal.sex === 'female' ? 'Hembra' : animal.sex === 'male' ? 'Macho' : 'Sin especificar'}</p>
                  </div>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-slate-500">{animal.description || 'Sin descripción'}</p>
                <p className="mt-2 text-xs text-slate-400">{animal.vaccines.length} vacunas · {animal.treatments.length} tratamientos · {animal.application_count} solicitudes</p>
                <div className="mt-4 flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1 gap-1.5" onClick={() => openModal(animal)}><Pencil size={14} /> Editar</Button>
                  <Button variant="ghost" size="sm" onClick={() => remove(animal.id)}><Trash2 size={15} className="text-rose-500" /></Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? `Editar a ${form.name}` : 'Registrar animal'} wide
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} loading={saving}>Guardar</Button></>}>
        <form onSubmit={save} className="space-y-4">
          {error && <Alert type="error">{error}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre" required><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
            <Field label="Especie">
              <select className="input" value={form.species} onChange={(e) => setForm({ ...form, species: e.target.value })}>
                <option value="dog">Perro</option><option value="cat">Gato</option>
              </select>
            </Field>
            <Field label="Edad aproximada"><input className="input" value={form.approximate_age} onChange={(e) => setForm({ ...form, approximate_age: e.target.value })} placeholder="Ej. 2 años" /></Field>
            <Field label="Sexo">
              <select className="input" value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value })}>
                <option value="unknown">Sin especificar</option><option value="female">Hembra</option><option value="male">Macho</option>
              </select>
            </Field>
            <Field label="Estado">
              <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="available">Disponible</option><option value="in_process">En proceso</option>
                <option value="adopted">Adoptado</option><option value="withdrawn">Retirado</option>
              </select>
            </Field>
            <Field label="Estado de salud"><input className="input" value={form.health_status} onChange={(e) => setForm({ ...form, health_status: e.target.value })} placeholder="Ej. Saludable, en tratamiento…" /></Field>
          </div>
          <Field label="Descripción"><textarea className="input min-h-20" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Fotos (URLs por línea)"><textarea className="input min-h-20" value={form.photos} onChange={(e) => setForm({ ...form, photos: e.target.value })} /></Field>
            <Field label="Vacunas (una por línea)"><textarea className="input min-h-20" value={form.vaccines} onChange={(e) => setForm({ ...form, vaccines: e.target.value })} /></Field>
            <Field label="Tratamientos (uno por línea)"><textarea className="input min-h-20" value={form.treatments} onChange={(e) => setForm({ ...form, treatments: e.target.value })} /></Field>
          </div>
          <button type="submit" className="hidden" />
        </form>
      </Modal>
    </>
  )
}
