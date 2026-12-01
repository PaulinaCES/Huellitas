import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, ClipboardList, CreditCard, HeartHandshake, MapPin, PawPrint, ShieldCheck, Users } from 'lucide-react'
import { money } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Card, PageHeader, SectionTitle, StatCard, Tabs } from '../../components/ui'
import PlacesMap from '../../components/PlacesMap'

export default function AdminDashboard() {
  const stats = useApiData<AnyRecord>('/admin/stats')
  const registrations = useApiData<AnyRecord[]>('/admin/registrations?status=pending')
  const logs = useApiData<AnyRecord[]>('/admin/logs')
  const clinics = useApiData<AnyRecord[]>('/public/clinics')
  const shelters = useApiData<AnyRecord[]>('/public/shelters')
  const [tab, setTab] = useState('resumen')

  return (
    <>
      <PageHeader title="Panel principal" description="Visión general de la plataforma Huellitas." />
      <Tabs
        active={tab}
        onChange={setTab}
        items={[
          { id: 'resumen', label: 'Resumen' },
          { id: 'mapa', label: 'Mapa' },
        ]}
      />

      {tab === 'mapa' ? (
        <Card className="p-6">
          <SectionTitle
            title="Mapa de clínicas y refugios"
            description="Ubicación de los establecimientos verificados en la plataforma."
          />
          <div className="mb-4 flex flex-wrap gap-3 text-sm">
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 font-semibold text-brand-800"><span className="size-2.5 rounded-full bg-brand-600" /> Clínicas ({(clinics.data ?? []).length})</span>
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 font-semibold text-amber-800"><span className="size-2.5 rounded-full bg-amber-500" /> Refugios ({(shelters.data ?? []).length})</span>
          </div>
          <PlacesMap clinics={clinics.data ?? []} shelters={shelters.data ?? []} className="h-[460px]" />
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {(clinics.data ?? []).slice(0, 2).map((c) => (
              <Link key={`c-${c.id}`} to={`/clinicas/${c.id}`} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 hover:bg-brand-50/40">
                <span className="grid size-9 place-items-center rounded-lg bg-brand-50 text-brand-700"><ShieldCheck size={16} /></span>
                <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{c.name}</p><p className="truncate text-xs text-slate-500"><MapPin size={12} className="mr-1 inline" />{c.city}</p></div>
              </Link>
            ))}
            {(shelters.data ?? []).slice(0, 2).map((s) => (
              <Link key={`s-${s.id}`} to={`/refugios/${s.id}`} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 hover:bg-amber-50/40">
                <span className="grid size-9 place-items-center rounded-lg bg-amber-50 text-amber-700"><HeartHandshake size={16} /></span>
                <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{s.name}</p><p className="truncate text-xs text-slate-500"><MapPin size={12} className="mr-1 inline" />{s.city}</p></div>
              </Link>
            ))}
          </div>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Usuarios" value={stats.data?.users ?? '—'} icon={<Users size={20} />} />
            <StatCard label="Clínicas verificadas" value={stats.data?.clinics ?? '—'} icon={<ShieldCheck size={20} />} tone="blue" />
            <StatCard label="Refugios verificados" value={stats.data?.shelters ?? '—'} icon={<HeartHandshake size={20} />} tone="green" />
            <StatCard label="Ingresos" value={money(stats.data?.revenue)} icon={<CreditCard size={20} />} tone="amber" />
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Citas registradas" value={stats.data?.appointments ?? '—'} icon={<CalendarDays size={20} />} hint={`${stats.data?.completedAppointments ?? 0} completadas`} />
            <StatCard label="Animales" value={stats.data?.animals ?? '—'} icon={<PawPrint size={20} />} />
            <StatCard label="Adopciones" value={stats.data?.adoptions ?? '—'} icon={<HeartHandshake size={20} />} />
            <StatCard label="Reportes perdidos" value={stats.data?.lostPets ?? '—'} icon={<PawPrint size={20} />} tone="amber" />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <SectionTitle title="Registros por verificar" action={<Link to="/admin/verificaciones" className="text-sm font-bold text-brand-700 hover:underline">Revisar</Link>} />
              {(registrations.data ?? []).length === 0 ? <p className="py-7 text-center text-sm text-slate-500">No hay solicitudes pendientes.</p> : (
                <div className="space-y-3">
                  {registrations.data?.slice(0, 5).map((item) => (
                    <Link key={`${item.type}-${item.id}`} to="/admin/verificaciones" className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-4 hover:bg-brand-50/40">
                      <div><p className="font-semibold text-slate-800">{item.name}</p><p className="text-xs text-slate-500">{item.type === 'clinic' ? 'Clínica' : 'Refugio'} · {item.city}{item.state ? `, ${item.state}` : ''}</p></div>
                      <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">Pendiente</span>
                    </Link>
                  ))}
                </div>
              )}
            </Card>
            <Card className="p-6">
              <SectionTitle title="Actividad reciente" action={<Link to="/admin/actividad" className="text-sm font-bold text-brand-700 hover:underline">Ver todo</Link>} />
              <div className="space-y-3">
                {(logs.data ?? []).slice(0, 5).map((item) => (
                  <div key={item.id} className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-brand-600"><ClipboardList size={16} /></span>
                    <div className="min-w-0"><p className="text-sm font-semibold text-slate-800">{item.action}</p><p className="truncate text-xs text-slate-500">{item.details} · {item.admin_name}</p></div>
                  </div>
                ))}
                {(logs.data ?? []).length === 0 && <p className="py-7 text-center text-sm text-slate-500">Sin actividad registrada.</p>}
              </div>
            </Card>
          </div>
          <Card className="mt-6 p-6">
            <SectionTitle title="Resumen financiero" />
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-emerald-50 p-4"><p className="text-xs font-semibold text-emerald-700">Ingresos exitosos</p><p className="mt-1 font-display text-xl font-bold text-emerald-800">{money(stats.data?.revenue)}</p></div>
              <div className="rounded-xl bg-amber-50 p-4"><p className="text-xs font-semibold text-amber-700">Reembolsos completados</p><p className="mt-1 font-display text-xl font-bold text-amber-800">{money(stats.data?.refunds)}</p></div>
              <div className="rounded-xl bg-brand-50 p-4"><p className="text-xs font-semibold text-brand-700">Usuarios clientes</p><p className="mt-1 font-display text-xl font-bold text-brand-800">{stats.data?.clients ?? '—'}</p></div>
            </div>
          </Card>
        </>
      )}
    </>
  )
}
