import { useState } from 'react'
import { CalendarDays, Check, MapPin, X } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { date, money } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, EmptyState, PageHeader, Tabs } from '../../components/ui'

export default function ClinicAgenda() {
  const { data: appointments, loading, reload } = useApiData<AnyRecord[]>('/clinic/appointments')
  const [tab, setTab] = useState('all')
  const [error, setError] = useState('')

  const rows = (appointments ?? []).filter((item) => {
    if (tab === 'pending') return item.status === 'pending_acceptance'
    if (tab === 'confirmed') return item.status === 'confirmed'
    if (tab === 'completed') return item.status === 'completed'
    if (tab === 'issues') return ['rejected', 'refund_pending', 'cancelled', 'payment_failed'].includes(item.status)
    return true
  })

  async function act(id: number, action: 'accept' | 'reject' | 'complete') {
    setError('')
    try {
      await api(`/clinic/appointments/${id}/${action}`, { method: 'POST' })
      reload()
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <>
      <PageHeader title="Agenda" description="Consulta las citas programadas y su estado." />
      {error && <div className="mb-4"><Alert type="error">{error}</Alert></div>}
      <Tabs active={tab} onChange={setTab} items={[
        { id: 'all', label: 'Todas', count: appointments?.length ?? 0 },
        { id: 'pending', label: 'Pendientes' },
        { id: 'confirmed', label: 'Confirmadas' },
        { id: 'completed', label: 'Completadas' },
        { id: 'issues', label: 'Canceladas / rechazadas' },
      ]} />
      {loading ? <Card className="p-10 text-center text-slate-500">Cargando…</Card> : rows.length === 0 ? (
        <Card><EmptyState icon={<CalendarDays size={26} />} title="No hay citas en esta sección" /></Card>
      ) : (
        <div className="space-y-4">
          {rows.map((item) => (
            <Card key={item.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><CalendarDays size={21} /></span>
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">{item.service_name} · {item.pet_name}</h2>
                    <p className="mt-1 text-sm text-slate-600">{item.client_name} <span className="text-slate-400">· {item.client_phone}</span></p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-slate-500">
                      <span>{date(item.date)} a las {item.time}</span>
                      <span className="flex items-center gap-1"><MapPin size={12} /> En consultorio</span>
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2"><Badge value={item.status} /><span className="font-bold text-brand-700">{money(item.total)}</span></div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-400">Pago: <Badge value={item.payment_status} /> · Reserva #{item.id}</p>
                <div className="flex gap-2">
                  {item.status === 'pending_acceptance' && <>
                    <Button size="sm" variant="outline" onClick={() => act(item.id, 'reject')} className="gap-1.5"><X size={15} /> Rechazar</Button>
                    <Button size="sm" onClick={() => act(item.id, 'accept')} className="gap-1.5"><Check size={15} /> Aceptar</Button>
                  </>}
                  {item.status === 'confirmed' && <Button size="sm" onClick={() => act(item.id, 'complete')} className="gap-1.5"><Check size={15} /> Marcar completada</Button>}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  )
}
