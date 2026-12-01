import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Camera } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, Field, ImageWithFallback, PageHeader, SectionTitle } from '../../components/ui'
import { Avatar } from '../../components/Avatar'

export default function ShelterProfile() {
  const { refresh } = useAuth()
  const { data: shelter, loading, reload } = useApiData<AnyRecord>('/shelter')
  const [form, setForm] = useState<AnyRecord>({})
  const [photo, setPhoto] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (shelter) setForm({
      name: shelter.name ?? '', description: shelter.description ?? '', phone: shelter.phone ?? '',
      email: shelter.email ?? '', address: shelter.address ?? '', city: shelter.city ?? '',
      state: shelter.state ?? '', latitude: shelter.latitude ?? '', longitude: shelter.longitude ?? '',
      photos: shelter.photos ?? [],
    })
  }, [shelter])

  async function save(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await api('/shelter', { method: 'PATCH', body: {
        ...form,
        latitude: form.latitude === '' ? null : Number(form.latitude),
        longitude: form.longitude === '' ? null : Number(form.longitude),
      } })
      await refresh()
      reload()
      setMessage('La información de tu refugio se actualizó.')
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  async function addPhoto() {
    if (!photo.trim()) return
    try {
      await api('/shelter/photos', { method: 'POST', body: { photos: [photo] } })
      setPhoto('')
      reload()
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  if (loading) return <Card className="p-10 text-center text-slate-500">Cargando…</Card>

  return (
    <>
      <PageHeader title="Mi refugio" description="Administra la información general y el estado de verificación." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6">
            <SectionTitle title="Logo del refugio" description="Haz clic en la imagen para subir o cambiar tu logo." />
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4">
              <Avatar size="lg" editable />
              <div><p className="font-bold text-slate-800">{form.name ?? 'Mi refugio'}</p><p className="text-xs text-slate-500">Este logo aparece en tu panel de refugio.</p></div>
            </div>
          </Card>
          <Card className="p-6">
            <SectionTitle title="Información general" />
            <form onSubmit={save} className="space-y-4">
              {message && <Alert type="success">{message}</Alert>}
              {error && <Alert type="error">{error}</Alert>}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Nombre del refugio" required><input className="input" value={form.name ?? ''} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
                <Field label="Teléfono"><input className="input" value={form.phone ?? ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
                <Field label="Correo de contacto"><input type="email" className="input" value={form.email ?? ''} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
                <Field label="Ciudad"><input className="input" value={form.city ?? ''} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
                <Field label="Estado"><input className="input" value={form.state ?? ''} onChange={(e) => setForm({ ...form, state: e.target.value })} /></Field>
                <Field label="Dirección"><input className="input" value={form.address ?? ''} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
                <Field label="Latitud"><input className="input" value={form.latitude ?? ''} onChange={(e) => setForm({ ...form, latitude: e.target.value })} /></Field>
                <Field label="Longitud"><input className="input" value={form.longitude ?? ''} onChange={(e) => setForm({ ...form, longitude: e.target.value })} /></Field>
              </div>
              <Field label="Descripción"><textarea className="input min-h-24" value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
              <Button type="submit" loading={saving}>Guardar cambios</Button>
            </form>
          </Card>
          <Card className="p-6">
            <SectionTitle title="Fotografías" description="Agrega fotos de tus instalaciones mediante URLs públicas." />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {(form.photos ?? []).map((url: string, index: number) => (
                <ImageWithFallback key={`${url}-${index}`} src={url} alt={`Fotografía ${index + 1}`} className="aspect-[4/3] w-full rounded-xl" />
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <input className="input" value={photo} onChange={(e) => setPhoto(e.target.value)} placeholder="https://ejemplo.com/foto.jpg" />
              <Button onClick={addPhoto} className="shrink-0 gap-2"><Camera size={16} /> Agregar</Button>
            </div>
          </Card>
        </div>
        <div className="space-y-6">
          <Card className="p-6">
            <SectionTitle title="Verificación" />
            <Badge value={shelter?.verification_status} />
            <p className="mt-3 text-sm text-slate-500">
              {shelter?.verification_status === 'approved'
                ? 'Tu refugio está verificado, visible para adoptantes y puede gestionar procesos.'
                : shelter?.verification_status === 'rejected'
                  ? `Solicitud rechazada. ${shelter.verification_note ?? ''}`
                  : 'Tu solicitud está en revisión por el administrador general.'}
            </p>
          </Card>
          <Card className="p-6">
            <SectionTitle title="Documentos" />
            {(shelter?.documents ?? []).length === 0 ? <p className="text-sm text-slate-500">No hay documentos registrados.</p> : (
              <ul className="space-y-2 text-sm">
                {shelter?.documents?.map((doc: string) => <li key={doc} className="rounded-lg bg-slate-50 px-3 py-2 text-slate-600">{doc}</li>)}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  )
}
