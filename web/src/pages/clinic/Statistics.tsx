import { BarChart3, CalendarDays, ClipboardList, CreditCard, Stethoscope, Users } from 'lucide-react'
import { money } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Card, PageHeader, StatCard } from '../../components/ui'

export default function ClinicStatistics() {
  const { data: stats, loading } = useApiData<AnyRecord>('/clinic/stats')

  if (loading) return <Card className="p-10 text-center text-slate-500">Cargando…</Card>

  const completed = Number(stats?.completed ?? 0)
  const appointments = Number(stats?.appointments ?? 0)
  const pending = Number(stats?.pending ?? 0)
  const percentage = (value: number) => `${appointments ? Math.round((value / appointments) * 100) : 0}%`

  return (
    <>
      <PageHeader title="Estadísticas" description="Indicadores de actividad de tu clínica." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Citas totales" value={appointments} icon={<CalendarDays size={20} />} />
        <StatCard label="Completadas" value={completed} icon={<CheckIcon />} tone="green" hint={percentage(completed)} />
        <StatCard label="Pendientes" value={pending} icon={<BarChart3 size={20} />} tone="amber" />
        <StatCard label="Ingresos" value={money(stats?.revenue)} icon={<CreditCard size={20} />} tone="blue" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">Distribución de citas</h2>
          <div className="mt-6 space-y-5">
            {[
              { label: 'Completadas', value: completed, color: 'bg-emerald-500' },
              { label: 'Pendientes de aceptación', value: pending, color: 'bg-amber-500' },
              { label: 'Otras', value: Math.max(appointments - completed - pending, 0), color: 'bg-slate-300' },
            ].map((item) => (
              <div key={item.label}>
                <div className="mb-1.5 flex justify-between text-sm"><span className="text-slate-600">{item.label}</span><strong className="text-slate-800">{item.value}</strong></div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${item.color}`} style={{ width: percentage(item.value) }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">Actividad registrada</h2>
          <div className="mt-6 grid grid-cols-2 gap-4">
            {[
              { label: 'Clientes atendidos', value: stats?.clients, icon: <Users size={18} /> },
              { label: 'Expedientes', value: stats?.records, icon: <ClipboardList size={18} /> },
              { label: 'Consultas activas', value: stats?.consultations, icon: <Stethoscope size={18} /> },
              { label: 'Ingresos por consulta', value: money(stats?.revenue), icon: <CreditCard size={18} /> },
            ].map((item) => (
              <div key={item.label} className="rounded-xl bg-slate-50 p-4">
                <span className="text-brand-600">{item.icon}</span>
                <p className="mt-3 font-display text-xl font-bold text-slate-900">{item.value}</p>
                <p className="text-xs text-slate-500">{item.label}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  )
}

function CheckIcon() {
  return <ClipboardList size={20} />
}
