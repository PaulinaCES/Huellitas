import { useState } from 'react'
import type { FormEvent } from 'react'
import { HeartHandshake, Pencil, Plus, Trash2 } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { date, photoOrDefault } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, EmptyState, Field, ImageWithFallback, Modal, PageHeader } from '../../components/ui'

const empty = { animalId: '', title: '', description: '', requirements: '' }
const FALLBACK = 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80'

export default function ShelterPosts() {
  const { data: posts, loading, reload } = useApiData<AnyRecord[]>('/shelter/posts')
  const animals = useApiData<AnyRecord[]>('/shelter/animals')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<number | null>(null)
  const [form, setForm] = useState({ ...empty })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const availableAnimals = (animals.data ?? []).filter((animal) => animal.status === 'available')

  function openModal(post?: AnyRecord) {
    setEditing(post?.id ?? null)
    setForm(post ? {
      animalId: String(post.animal_id), title: post.title, description: post.description ?? '', requirements: post.requirements ?? '',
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
        animalId: Number(form.animalId), title: form.title,
        description: form.description || null, requirements: form.requirements || null,
      }
      if (editing) await api(`/shelter/posts/${editing}`, { method: 'PATCH', body: { title: payload.title, description: payload.description, requirements: payload.requirements } })
      else await api('/shelter/posts', { method: 'POST', body: payload })
      reload()
      setOpen(false)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  async function toggle(post: AnyRecord) {
    await api(`/shelter/posts/${post.id}`, { method: 'PATCH', body: { available: !post.available } })
    reload()
  }

  async function remove(id: number) {
    if (!window.confirm('¿Cerrar esta publicación? Si tiene solicitudes sólo se desactivará.')) return
    await api(`/shelter/posts/${id}`, { method: 'DELETE' })
    reload()
  }

  return (
    <>
      <PageHeader title="Publicaciones de adopción" description="Muestra a los animales disponibles y recibe solicitudes de adopción."
        action={<Button onClick={() => openModal()} className="gap-2"><Plus size={17} /> Nueva publicación</Button>} />
      {loading ? <Card className="p-10 text-center text-slate-500">Cargando…</Card> : !posts?.length ? (
        <Card><EmptyState icon={<HeartHandshake size={26} />} title="No hay publicaciones" description="Publica un animal disponible para recibir solicitudes." action={<Button onClick={() => openModal()}>Crear publicación</Button>} /></Card>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <Card key={post.id} className="flex flex-wrap items-center gap-4 p-4">
              <ImageWithFallback src={photoOrDefault(post.animal_photos, FALLBACK)} alt={post.animal_name} className="size-24 shrink-0 rounded-xl" />
              <div className="min-w-56 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-slate-900">{post.title}</h2>
                  <Badge value={post.available ? 'active' : 'closed'} fallback={post.available ? 'Activa' : 'Cerrada'} />
                  <Badge value={post.animal_species} />
                </div>
                <p className="mt-1 text-sm text-slate-500">{post.description || 'Sin descripción'}</p>
                <p className="mt-1 text-xs text-slate-400">Publicada el {date(post.published_at)} · {post.applications_count} solicitudes</p>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => toggle(post)}>{post.available ? 'Cerrar' : 'Activar'}</Button>
                <Button variant="outline" size="sm" onClick={() => openModal(post)}><Pencil size={15} /></Button>
                <Button variant="ghost" size="sm" onClick={() => remove(post.id)}><Trash2 size={15} className="text-rose-500" /></Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Editar publicación' : 'Nueva publicación'}
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} loading={saving}>Guardar</Button></>}>
        <form onSubmit={save} className="space-y-4">
          {error && <Alert type="error">{error}</Alert>}
          {!editing && (
            <Field label="Animal" required hint="Sólo aparecen animales disponibles sin publicación activa.">
              <select className="input" value={form.animalId} onChange={(e) => setForm({ ...form, animalId: e.target.value })} required>
                <option value="">Selecciona un animal</option>
                {availableAnimals.map((animal) => <option key={animal.id} value={animal.id}>{animal.name} · {animal.species === 'dog' ? 'Perro' : 'Gato'}</option>)}
              </select>
            </Field>
          )}
          <Field label="Título" required><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ej. Luna busca una familia" required /></Field>
          <Field label="Descripción"><textarea className="input min-h-20" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <Field label="Requisitos para adoptar"><textarea className="input min-h-20" value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} placeholder="Ej. Vivienda segura, compromiso de esterilización…" /></Field>
          <button type="submit" className="hidden" />
        </form>
      </Modal>
    </>
  )
}
