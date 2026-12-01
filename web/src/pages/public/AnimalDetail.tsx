import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Check, Heart, MapPin, ShieldCheck } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { photoOrDefault } from '../../lib/format'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, Field, ImageWithFallback, Loading, Modal, PhotoGallery } from '../../components/ui'

const FALLBACK = 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=1200&q=80'

export default function AnimalDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [animal, setAnimal] = useState<AnyRecord | null>(null)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ message: '', experience: '', housing: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => { api(`/public/animals/${id}`).then(setAnimal).catch((e: Error) => setError(e.message)) }, [id])

  if (error) return <div className="mx-auto max-w-3xl px-4 py-16"><Alert type="error">{error}</Alert></div>
  if (!animal) return <Loading />

  function startApplication() {
    if (!user) { navigate('/ingresar'); return }
    if (user.role !== 'client') { setError('Solo los clientes pueden enviar solicitudes de adopción.'); return }
    setOpen(true)
  }

  async function submit() {
    setSaving(true)
    setError('')
    try {
      await api('/adoptions', {
        method: 'POST',
        body: { postId: animal?.post?.post_id, ...form },
      })
      setDone(true)
      setAnimal((current) => current ? { ...current, already_applied: true } : current)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link to="/adopciones" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-brand-700"><ArrowLeft size={16} /> Volver a adopciones</Link>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden self-start">
          <ImageWithFallback src={photoOrDefault(animal.photos, FALLBACK)} alt={animal.name} className="aspect-square w-full" />
          <PhotoGallery photos={animal.photos} alt={animal.name} className="p-4" />
        </Card>
        <div className="space-y-5">
          <Card className="p-6">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-3xl font-bold text-slate-900">{animal.name}</h1>
              <Badge value={animal.species} />
              <Badge value={animal.status} />
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500"><MapPin size={15} /> {animal.shelter_name} · {animal.shelter_city}</p>
            <p className="mt-5 text-sm leading-relaxed text-slate-600">{animal.post.post_description || animal.description}</p>
            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 text-sm">
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Edad aproximada</dt><dd className="mt-1 font-semibold text-slate-700">{animal.approximate_age || 'No indicada'}</dd></div>
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Sexo</dt><dd className="mt-1 font-semibold text-slate-700">{animal.sex === 'male' ? 'Macho' : animal.sex === 'female' ? 'Hembra' : 'No indicado'}</dd></div>
              <div className="col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Estado de salud</dt><dd className="mt-1 font-semibold text-slate-700">{animal.health_status || 'No indicado'}</dd></div>
            </dl>
            <div className="mt-6">
              {animal.already_applied ? (
                <div className="rounded-xl bg-brand-50 p-4 text-sm text-brand-800">
                  <p className="flex items-center gap-2 font-bold"><Check size={17} /> Ya enviaste una solicitud</p>
                  <p className="mt-1 text-brand-700/80">Puedes seguir el proceso desde tu espacio de cliente.</p>
                  <Link to="/cliente/adopciones" className="mt-3 inline-block font-semibold underline">Ver mis solicitudes</Link>
                </div>
              ) : (
                <Button size="lg" className="w-full" onClick={startApplication}><Heart size={18} /> Solicitar adopción</Button>
              )}
            </div>
          </Card>
          <Card className="p-6">
            <h2 className="font-display text-lg font-bold text-slate-900">Información adicional</h2>
            <div className="mt-4 space-y-4 text-sm">
              <div>
                <p className="mb-2 flex items-center gap-2 font-semibold text-slate-700"><ShieldCheck size={16} className="text-brand-600" /> Vacunas</p>
                <div className="flex flex-wrap gap-2">{animal.vaccines.length ? animal.vaccines.map((item: string) => <span key={item} className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">{item}</span>) : <span className="text-slate-400">Sin información</span>}</div>
              </div>
              <div>
                <p className="mb-2 flex items-center gap-2 font-semibold text-slate-700"><CalendarDays size={16} className="text-brand-600" /> Tratamientos</p>
                <div className="flex flex-wrap gap-2">{animal.treatments.length ? animal.treatments.map((item: string) => <span key={item} className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">{item}</span>) : <span className="text-slate-400">Sin información</span>}</div>
              </div>
              {animal.post.requirements && <p className="rounded-xl bg-sand-50 p-4 text-slate-700"><span className="font-bold">Requisitos:</span> {animal.post.requirements}</p>}
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Solicitar adopción de ${animal.name}`}
        footer={<>
          <Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
          <Button onClick={submit} loading={saving} disabled={done}>Enviar solicitud</Button>
        </>}
      >
        {done ? (
          <Alert type="success">Tu solicitud fue enviada. El refugio la revisará y podrás seguir el proceso desde tu espacio.</Alert>
        ) : (
          <div className="space-y-4">
            {error && <Alert type="error">{error}</Alert>}
            <p className="text-sm text-slate-500">Cuéntale al refugio por qué serías un buen hogar para {animal.name}.</p>
            <Field label="Mensaje" required>
              <textarea className="input min-h-24" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="¿Por qué quieres adoptarlo?" />
            </Field>
            <Field label="Experiencia con mascotas">
              <input className="input" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} placeholder="Ej. He tenido perros durante 5 años" />
            </Field>
            <Field label="Tipo de vivienda">
              <input className="input" value={form.housing} onChange={(e) => setForm({ ...form, housing: e.target.value })} placeholder="Ej. Casa con patio / Departamento" />
            </Field>
          </div>
        )}
      </Modal>
    </div>
  )
}
