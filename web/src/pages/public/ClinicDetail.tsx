import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Clock, Heart, MapPin, Phone, Stethoscope } from 'lucide-react'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { DAYS } from '../../lib/types'
import { money, photoOrDefault } from '../../lib/format'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, ImageWithFallback, Loading, PhotoGallery, SectionTitle } from '../../components/ui'

const FALLBACK = 'https://images.unsplash.com/photo-1628009368231-7bb7cfcb0def?auto=format&fit=crop&w=1200&q=80'

export default function ClinicDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [clinic, setClinic] = useState<AnyRecord | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api(`/public/clinics/${id}`).then(setClinic).catch((e: Error) => setError(e.message))
  }, [id])

  if (error) return <div className="mx-auto max-w-3xl px-4 py-16"><Alert type="error">{error}</Alert></div>
  if (!clinic) return <Loading />

  const book = (serviceId?: number) => {
    if (!user) { navigate('/ingresar'); return }
    if (user.role !== 'client') { navigate('/'); return }
    navigate(`/cliente/reservar?clinic=${clinic.id}${serviceId ? `&service=${serviceId}` : ''}`)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link to="/clinicas" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-brand-700">
        <ArrowLeft size={16} /> Volver a clínicas
      </Link>
      <Card className="overflow-hidden">
        <ImageWithFallback src={photoOrDefault(clinic.photos, FALLBACK)} alt={clinic.name} className="h-64 w-full sm:h-80" />
        <PhotoGallery photos={clinic.photos} alt={clinic.name} className="p-4 pb-0" />
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-3xl font-bold text-slate-900">{clinic.name}</h1>
                <Badge value={clinic.verification_status === 'approved' ? 'approved' : 'pending'} fallback={clinic.verification_status === 'approved' ? 'Verificada' : 'En verificación'} />
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500"><MapPin size={15} /> {clinic.address}, {clinic.city}{clinic.state ? `, ${clinic.state}` : ''}</p>
            </div>
            <Button onClick={() => book()} className="gap-2"><Stethoscope size={17} /> Reservar cita</Button>
          </div>
          <p className="mt-5 max-w-3xl text-sm leading-relaxed text-slate-600">{clinic.description}</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {clinic.phone && <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-semibold text-slate-400">Teléfono</p><p className="mt-1 flex items-center gap-2 text-sm font-semibold text-slate-700"><Phone size={15} /> {clinic.phone}</p></div>}
            {clinic.email && <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-semibold text-slate-400">Correo</p><p className="mt-1 truncate text-sm font-semibold text-slate-700">{clinic.email}</p></div>}
            <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-semibold text-slate-400">Servicios</p><p className="mt-1 text-sm font-semibold text-slate-700">{clinic.services.length} disponibles</p></div>
          </div>
        </div>
      </Card>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6">
            <SectionTitle title="Servicios y precios" description="Selecciona un servicio para iniciar tu reservación." />
            <div className="divide-y divide-slate-100">
              {clinic.services.map((service: AnyRecord) => (
                <div key={service.id} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
                  <div>
                    <h3 className="font-semibold text-slate-800">{service.name}</h3>
                    <p className="mt-0.5 text-sm text-slate-500">{service.description}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-display text-lg font-bold text-brand-700">{money(service.price)}</span>
                    <Button size="sm" onClick={() => book(service.id)}>Reservar</Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-6">
            <SectionTitle title="Horarios de atención" />
            <div className="grid gap-2 sm:grid-cols-2">
              {clinic.hours.map((hour: AnyRecord) => (
                <div key={hour.id} className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm ${hour.available ? 'bg-slate-50' : 'bg-slate-50 opacity-50'}`}>
                  <span className="flex items-center gap-2 font-semibold text-slate-700"><Clock size={15} className="text-brand-600" /> {DAYS[hour.day_of_week]}</span>
                  <span className={hour.available ? 'text-slate-600' : 'text-slate-400'}>
                    {hour.available ? `${hour.open_time} – ${hour.close_time}` : 'Cerrado'}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
        <div className="space-y-6">
          <Card className="p-6">
            <SectionTitle title="Ubicación" />
            {clinic.latitude && clinic.longitude ? (
              <iframe
                title={`Mapa de ${clinic.name}`}
                className="h-64 w-full rounded-xl border-0"
                loading="lazy"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${clinic.longitude - 0.01}%2C${clinic.latitude - 0.01}%2C${clinic.longitude + 0.01}%2C${clinic.latitude + 0.01}&layer=mapnik&marker=${clinic.latitude}%2C${clinic.longitude}`}
              />
            ) : <p className="text-sm text-slate-500">Ubicación no disponible.</p>}
            <p className="mt-3 flex items-start gap-2 text-sm text-slate-600"><MapPin size={16} className="mt-0.5 shrink-0 text-brand-600" /> {clinic.address}</p>
          </Card>
          <Card className="bg-brand-50 p-6">
            <Heart size={22} className="text-brand-700" />
            <h3 className="mt-3 font-display font-bold text-brand-900">Paga al reservar, sin sorpresas</h3>
            <p className="mt-2 text-sm text-brand-800/80">El precio se muestra antes de confirmar. Si la clínica no acepta tu solicitud, tu pago se reembolsa completamente.</p>
          </Card>
        </div>
      </div>
    </div>
  )
}
