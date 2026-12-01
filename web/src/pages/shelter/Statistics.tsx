import { BarChart3, CheckCircle2, HeartHandshake, PawPrint, Users } from 'lucide-react'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Card, PageHeader, StatCard } from '../../components/ui'

export default function ShelterStatistics() {
  const { data: stats, loading } = useApiData<AnyRecord>('/shelter/stats')

  if (loading) return <Card className="p-10 text-center text-slate-500">Cargando…</Card>

  const animals = Number(stats?.animals ?? 0)
  const percent = (value: number) => `${animals ? Math.round((value / animals) * 100) : 0}%`

  return (
    <>
      <PageHeader title="Estadísticas" description="Indicadores de rescate, adopciones y procesos de tu refugio." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Animales rescatados" value={animals} icon={<PawPrint size={20} />} />
        <StatCard label="Disponibles" value={stats?.available} icon={<CheckCircle2 size={20} />} tone="green" />
        <StatCard label="En proceso" value={stats?.inProcess} icon={<BarChart3 size={20} />} tone="amber" />
        <StatCard label="Adoptados" value={stats?.adopted} icon={<HeartHandshake size={20} />} tone="blue" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">Estatus de los animales</h2>
          <div className="mt-6 space-y-5">
            {[
              { label: 'Disponibles', value: Number(stats?.available ?? 0), color: 'bg-emerald-500' },
              { label: 'En proceso de adopción', value: Number(stats?.inProcess ?? 0), color: 'bg-amber-500' },
              { label: 'Adoptados', value: Number(stats?.adopted ?? 0), color: 'bg-brand-600' },
            ].map((item) => (
              <div key={item.label}>
                <div className="mb-1.5 flex justify-between text-sm"><span className="text-slate-600">{item.label}</span><strong className="text-slate-800">{item.value}</strong></div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${item.color}`} style={{ width: percent(item.value) }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">Procesos de adopción</h2>
          <div className="mt-6 grid grid-cols-2 gap-4">
            {[
              { label: 'Solicitudes recibidas', value: stats?.applications, icon: <Users size={18} /> },
              { label: 'Pendientes de revisión', value: stats?.pendingApplications, icon: <BarChart3 size={18} /> },
              { label: 'Adopciones formalizadas', value: stats?.adoptions, icon: <HeartHandshake size={18} /> },
              { label: 'Tasa de adopción', value: percent(Number(stats?.adopted ?? 0)), icon: <CheckCircle2 size={18} /> },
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
