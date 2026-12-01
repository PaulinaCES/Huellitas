import { Link } from 'react-router-dom'
import { CheckCircle2, HeartHandshake, Home, PawPrint, Users } from 'lucide-react'
import { useAuth } from '../../lib/auth'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Card, PageHeader, SectionTitle, StatCard } from '../../components/ui'

export default function ShelterDashboard() {
  const { user } = useAuth()
  const shelter = useApiData<AnyRecord>('/shelter')
  const stats = useApiData<AnyRecord>('/shelter/stats')
  const applications = useApiData<AnyRecord[]>('/shelter/applications?status=submitted')

  if (!user?.verified) {
    return (
      <>
        <PageHeader title="Mi refugio" description="Estado de tu solicitud de registro." />
        <Alert type="warning">Tu refugio está en proceso de verificación. Cuando sea aprobado podrás publicar animales y gestionar adopciones.</Alert>
        <Card className="mt-6 p-6">
          <SectionTitle title={shelter.data?.name ?? 'Mi refugio'} description={shelter.data?.city} />
          <p className="text-sm text-slate-600">{shelter.data?.description}</p>
          <div className="mt-4"><Badge value={shelter.data?.verification_status} /></div>
        </Card>
      </>
    )
  }

  return (
    <>
      <PageHeader title={`Hola, ${shelter.data?.name ?? user.name}`} description="Resumen de animales, solicitudes y adopciones de tu refugio." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Animales rescatados" value={stats.data?.animals ?? '—'} icon={<PawPrint size={20} />} />
        <StatCard label="Disponibles" value={stats.data?.available ?? '—'} icon={<CheckCircle2 size={20} />} tone="green" />
        <StatCard label="Solicitudes activas" value={stats.data?.pendingApplications ?? '—'} icon={<Users size={20} />} tone="amber" />
        <StatCard label="Adopciones" value={stats.data?.adoptions ?? '—'} icon={<HeartHandshake size={20} />} tone="blue" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6">
            <SectionTitle title="Solicitudes nuevas" action={<Link to="/refugio/solicitudes" className="text-sm font-bold text-brand-700 hover:underline">Ver todas</Link>} />
            {(applications.data ?? []).length === 0 ? (
              <p className="py-7 text-center text-sm text-slate-500">No hay solicitudes nuevas por revisar.</p>
            ) : (
              <div className="space-y-3">
                {applications.data?.slice(0, 5).map((item) => (
                  <Link key={item.id} to="/refugio/solicitudes" className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-4 hover:bg-brand-50/40">
                    <div>
                      <p className="font-semibold text-slate-800">{item.applicant_name} · {item.animal_name}</p>
                      <p className="text-xs text-slate-500">{item.applicant_phone} · {item.post_title}</p>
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
                { to: '/refugio/animales', label: 'Registrar animal', icon: <PawPrint size={18} /> },
                { to: '/refugio/publicaciones', label: 'Publicar en adopción', icon: <HeartHandshake size={18} /> },
                { to: '/refugio/entrevistas', label: 'Programar entrevista', icon: <Users size={18} /> },
                { to: '/refugio/seguimiento', label: 'Registrar seguimiento', icon: <CheckCircle2 size={18} /> },
              ].map((item) => (
                <Link key={item.to} to={item.to} className="flex items-center gap-3 rounded-xl bg-slate-50 p-4 text-sm font-semibold text-slate-700 hover:bg-brand-50">
                  <span className="text-brand-600">{item.icon}</span> {item.label}
                </Link>
              ))}
            </div>
          </Card>
        </div>
        <Card className="h-fit p-6">
          <SectionTitle title="Mi refugio" />
          <div className="space-y-2 text-sm text-slate-600">
            <p className="flex items-center gap-2"><Home size={16} className="text-brand-600" /> {shelter.data?.address}, {shelter.data?.city}</p>
            <p>{shelter.data?.phone}</p>
            <div><Badge value="approved" fallback="Verificado" /></div>
          </div>
          <Link to="/refugio/perfil" className="mt-5 block rounded-xl bg-brand-50 px-4 py-2.5 text-center text-sm font-semibold text-brand-700">Editar información</Link>
          <div className="mt-5 border-t border-slate-100 pt-5 text-xs text-slate-500">
            <p>{stats.data?.inProcess ?? 0} animales en proceso</p>
            <p className="mt-1">{stats.data?.applications ?? 0} solicitudes recibidas</p>
          </div>
        </Card>
      </div>
    </>
  )
}
