import { Link } from 'react-router-dom'
import { CalendarDays, CreditCard, HeartHandshake, MapPin, PawPrint, PlusCircle, Stethoscope } from 'lucide-react'
import { useAuth } from '../../lib/auth'
import { date, money } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Badge, Card, PageHeader, SectionTitle, StatCard } from '../../components/ui'

export default function ClientDashboard() {
  const { user } = useAuth()
  const pets = useApiData<AnyRecord[]>('/client/pets')
  const appointments = useApiData<AnyRecord[]>('/client/appointments')
  const payments = useApiData<AnyRecord[]>('/client/payments')
  const applications = useApiData<AnyRecord[]>('/adoptions/mine')
  const notifications = useApiData<AnyRecord[]>('/client/notifications')

  const upcoming = (appointments.data ?? [])
    .filter((item) => ['confirmed', 'pending_acceptance'].includes(item.status))
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .slice(0, 5)
  const spent = (payments.data ?? [])
    .filter((item) => item.status === 'succeeded')
    .reduce((sum, item) => sum + Number(item.amount), 0)

  return (
    <>
      <PageHeader
        title={`Hola, ${user?.name.split(' ')[0] ?? ''} 👋`}
        description="Aquí tienes un resumen de tus mascotas, citas y adopciones."
        action={<Link to="/cliente/reservar" className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"><PlusCircle size={17} /> Nueva cita</Link>}
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Mis mascotas" value={pets.data?.length ?? '—'} icon={<PawPrint size={20} />} />
        <StatCard label="Citas activas" value={upcoming.length} icon={<CalendarDays size={20} />} tone="blue" />
        <StatCard label="En adopción" value={applications.data?.length ?? '—'} icon={<HeartHandshake size={20} />} tone="amber" />
        <StatCard label="Pagos realizados" value={money(spent)} icon={<CreditCard size={20} />} tone="green" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6">
            <SectionTitle title="Próximas citas" action={<Link to="/cliente/citas" className="text-sm font-bold text-brand-700 hover:underline">Ver todas</Link>} />
            {upcoming.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">No tienes citas programadas.</p>
            ) : (
              <div className="space-y-3">
                {upcoming.map((item) => (
                  <Link key={item.id} to="/cliente/citas" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-4 transition hover:border-brand-200 hover:bg-brand-50/40">
                    <div className="flex items-center gap-3">
                      <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-700"><Stethoscope size={20} /></span>
                      <div>
                        <p className="font-semibold text-slate-800">{item.service_name} · {item.pet_name}</p>
                        <p className="text-xs text-slate-500">{item.clinic_name} · {date(item.date)} a las {item.time}</p>
                      </div>
                    </div>
                    <Badge value={item.status} />
                  </Link>
                ))}
              </div>
            )}
          </Card>
          <Card className="p-6">
            <SectionTitle title="Mis mascotas" action={<Link to="/cliente/mascotas" className="text-sm font-bold text-brand-700 hover:underline">Administrar</Link>} />
            <div className="grid gap-3 sm:grid-cols-2">
              {(pets.data ?? []).slice(0, 4).map((pet) => (
                <Link key={pet.id} to={`/cliente/mascotas/${pet.id}`} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 transition hover:bg-brand-50">
                  <span className="grid size-10 place-items-center rounded-xl bg-white text-brand-600"><PawPrint size={19} /></span>
                  <div><p className="font-semibold text-slate-800">{pet.name}</p><p className="text-xs text-slate-500">{pet.breed || 'Sin raza'} · {pet.records_count} registros</p></div>
                </Link>
              ))}
            </div>
          </Card>
        </div>
        <div className="space-y-6">
          <Card className="p-6">
            <SectionTitle title="Notificaciones" action={<Link to="/cliente/perfil" className="text-sm font-bold text-brand-700 hover:underline">Ver perfil</Link>} />
            <div className="space-y-3">
              {(notifications.data ?? []).slice(0, 4).map((item) => (
                <div key={item.id} className={`rounded-xl border p-3 ${item.is_read ? 'border-slate-100 bg-white' : 'border-brand-100 bg-brand-50/50'}`}>
                  <p className="text-sm font-semibold text-slate-800">{item.title}</p>
                  <p className="mt-1 text-xs text-slate-500">{item.message}</p>
                </div>
              ))}
              {(notifications.data ?? []).length === 0 && <p className="text-sm text-slate-500">No tienes notificaciones.</p>}
            </div>
          </Card>
          <Card className="bg-brand-900 p-6 text-white">
            <MapPin size={22} className="text-brand-300" />
            <h3 className="mt-3 font-display text-lg font-bold">¿Perdiste a tu mascota?</h3>
            <p className="mt-2 text-sm text-brand-100">Publica un reporte con su ubicación para recibir ayuda.</p>
            <Link to="/cliente/reportes" className="mt-4 inline-flex rounded-xl bg-white px-4 py-2 text-sm font-bold text-brand-800">Crear reporte</Link>
          </Card>
        </div>
      </div>
    </>
  )
}
