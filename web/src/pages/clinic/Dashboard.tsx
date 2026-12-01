import { Link } from 'react-router-dom'
import { CalendarDays, CheckCircle2, ClipboardList, CreditCard, Inbox, MapPin, Stethoscope, Users } from 'lucide-react'
import { useAuth } from '../../lib/auth'
import { money } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Card, PageHeader, SectionTitle, StatCard } from '../../components/ui'

export default function ClinicDashboard() {
  const { user } = useAuth()
  const clinic = useApiData<AnyRecord>('/clinic')
  const stats = useApiData<AnyRecord>('/clinic/stats')
  const requests = useApiData<AnyRecord[]>('/clinic/requests')

  if (!user?.verified) {
    return (
      <>
        <PageHeader title="Mi clínica" description="Estado de tu solicitud de registro." />
        <Alert type="warning">Tu clínica está en proceso de verificación. Podrás usar la agenda, servicios y expedientes cuando un administrador apruebe tu solicitud.</Alert>
        <Card className="mt-6 p-6">
          <SectionTitle title={clinic.data?.name ?? 'Mi clínica'} description={clinic.data?.city} />
          <p className="text-sm text-slate-600">{clinic.data?.description}</p>
          <div className="mt-4"><Badge value={clinic.data?.verification_status} /></div>
        </Card>
      </>
    )
  }

  return (
    <>
      <PageHeader title={`Hola, ${clinic.data?.name ?? user.name}`} description="Resumen de la actividad de tu clínica." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Citas recibidas" value={stats.data?.appointments ?? '—'} icon={<CalendarDays size={20} />} />
        <StatCard label="Pendientes de aceptar" value={stats.data?.pending ?? '—'} icon={<Inbox size={20} />} tone="amber" />
        <StatCard label="Consultas realizadas" value={stats.data?.consultations ?? '—'} icon={<ClipboardList size={20} />} tone="blue" />
        <StatCard label="Ingresos registrados" value={money(stats.data?.revenue ?? 0)} icon={<CreditCard size={20} />} tone="green" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6">
            <SectionTitle title="Solicitudes por atender" action={<Link to="/clinica/solicitudes" className="text-sm font-bold text-brand-700 hover:underline">Ver todas</Link>} />
            {requests.data?.length === 0 ? <p className="py-6 text-center text-sm text-slate-500">No tienes solicitudes pendientes.</p> : (
              <div className="space-y-3">
                {requests.data?.slice(0, 5).map((item) => (
                  <Link key={item.id} to="/clinica/solicitudes" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-4 transition hover:border-brand-200 hover:bg-brand-50/40">
                    <div>
                      <p className="font-semibold text-slate-800">{item.client_name} · {item.pet_name}</p>
                      <p className="text-xs text-slate-500">{item.service_name} · {item.date} a las {item.time}</p>
                    </div>
                    <Badge value={item.status} />
                  </Link>
                ))}
              </div>
            )}
          </Card>
          <Card className="p-6">
            <SectionTitle title="Accesos rápidos" />
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { to: '/clinica/agenda', label: 'Ver agenda', icon: <CalendarDays size={18} /> },
                { to: '/clinica/expedientes', label: 'Registrar consulta', icon: <ClipboardList size={18} /> },
                { to: '/clinica/servicios', label: 'Servicios y precios', icon: <Stethoscope size={18} /> },
                { to: '/clinica/clientes', label: 'Clientes atendidos', icon: <Users size={18} /> },
              ].map((item) => (
                <Link key={item.to} to={item.to} className="flex items-center gap-3 rounded-xl bg-slate-50 p-4 text-sm font-semibold text-slate-700 hover:bg-brand-50">
                  <span className="text-brand-600">{item.icon}</span> {item.label}
                </Link>
              ))}
            </div>
          </Card>
        </div>
        <Card className="h-fit p-6">
          <SectionTitle title="Mi establecimiento" />
          <div className="space-y-3 text-sm">
            <p className="flex items-start gap-2 text-slate-600"><MapPin size={16} className="mt-0.5 shrink-0 text-brand-600" /> {clinic.data?.address}, {clinic.data?.city}</p>
            <p className="text-slate-600">{clinic.data?.phone}</p>
            <div className="flex items-center gap-2"><Badge value="approved" fallback="Verificada" /><CheckCircle2 size={16} className="text-emerald-600" /></div>
          </div>
          <Link to="/clinica/perfil" className="mt-5 block rounded-xl bg-brand-50 px-4 py-2.5 text-center text-sm font-semibold text-brand-700">Editar información</Link>
          <div className="mt-5 border-t border-slate-100 pt-5 text-xs text-slate-500">
            <p>{stats.data?.clients ?? 0} clientes atendidos</p>
            <p className="mt-1">{stats.data?.records ?? 0} registros médicos</p>
          </div>
        </Card>
      </div>
    </>
  )
}
