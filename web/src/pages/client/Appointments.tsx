import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, CreditCard, MapPin, PlusCircle } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { date, money } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, EmptyState, Modal, PageHeader, Tabs } from '../../components/ui'

export default function Appointments() {
  const { data: appointments, loading, reload } = useApiData<AnyRecord[]>('/client/appointments')
  const [tab, setTab] = useState('all')
  const [paying, setPaying] = useState<AnyRecord | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const filtered = (appointments ?? []).filter((item) => {
    if (tab === 'upcoming') return ['pending_payment', 'pending_acceptance', 'confirmed'].includes(item.status)
    if (tab === 'history') return ['completed', 'cancelled', 'refunded', 'rejected', 'refund_pending'].includes(item.status)
    if (tab === 'issues') return ['payment_failed', 'refund_pending'].includes(item.status)
    return true
  })

  async function pay(simulateFailure = false) {
    if (!paying) return
    setBusy(true)
    setError('')
    try {
      await api(`/client/appointments/${paying.id}/pay`, { method: 'POST', body: { simulateFailure } })
      reload()
      setPaying(null)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  async function cancel(id: number) {
    if (!window.confirm('¿Cancelar la reservación? Se solicitará el reembolso completo si ya pagaste.')) return
    await api(`/client/appointments/${id}/cancel`, { method: 'POST' })
    reload()
  }

  return (
    <>
      <PageHeader title="Mis citas" description="Consulta el estado de tus reservaciones y administra tus pagos."
        action={<Link to="/cliente/reservar" className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"><PlusCircle size={17} /> Nueva reservación</Link>} />
      <Tabs active={tab} onChange={setTab} items={[
        { id: 'all', label: 'Todas', count: appointments?.length ?? 0 },
        { id: 'upcoming', label: 'Próximas' },
        { id: 'history', label: 'Historial' },
        { id: 'issues', label: 'Reembolsos y fallos' },
      ]} />
      {loading ? <Card className="p-10 text-center text-slate-500">Cargando…</Card> : filtered.length === 0 ? (
        <Card><EmptyState icon={<CalendarDays size={26} />} title="No hay citas en esta sección" description="Reserva una cita en alguna de nuestras clínicas verificadas." action={<Link to="/clinicas" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white">Explorar clínicas</Link>} /></Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <Card key={item.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><CalendarDays size={21} /></span>
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">{item.service_name} · {item.pet_name}</h2>
                    <p className="mt-1 text-sm text-slate-600">{item.clinic_name}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span>{date(item.date)} a las {item.time}</span>
                      {item.clinic_city && <span className="flex items-center gap-1"><MapPin size={12} /> {item.clinic_city}</span>}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Badge value={item.status} />
                  <span className="font-display text-lg font-bold text-brand-700">{money(item.total)}</span>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-400">
                  Pago: <Badge value={item.payment_status} /> · Reserva #{item.id}
                </p>
                <div className="flex gap-2">
                  {item.status === 'pending_payment' && <Button size="sm" onClick={() => { setPaying(item); setError('') }}><CreditCard size={15} /> Pagar ahora</Button>}
                  {['pending_acceptance', 'confirmed'].includes(item.status) && <Button size="sm" variant="outline" onClick={() => cancel(item.id)}>Cancelar cita</Button>}
                  {item.status === 'refund_pending' && <Link to="/cliente/pagos" className="rounded-xl bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700">Ver reembolso</Link>}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={Boolean(paying)} onClose={() => setPaying(null)} title="Pagar reservación"
        footer={<>
          <Button variant="ghost" onClick={() => setPaying(null)}>Cancelar</Button>
          <Button variant="outline" onClick={() => pay(true)} loading={busy}>Simular pago fallido</Button>
          <Button onClick={() => pay(false)} loading={busy}>Pagar {money(paying?.total)}</Button>
        </>}>
        <div className="space-y-4">
          {error && <Alert type="error">{error}</Alert>}
          <Alert type="info">El pago es una simulación. No se almacenan datos de tarjeta ni se contacta a proveedores externos.</Alert>
          <div className="rounded-xl bg-slate-50 p-4 text-sm">
            <p><span className="text-slate-500">Servicio:</span> <strong>{paying?.service_name}</strong></p>
            <p className="mt-1"><span className="text-slate-500">Mascota:</span> <strong>{paying?.pet_name}</strong></p>
            <p className="mt-1"><span className="text-slate-500">Clínica:</span> <strong>{paying?.clinic_name}</strong></p>
            <p className="mt-1"><span className="text-slate-500">Fecha:</span> <strong>{date(paying?.date)} a las {paying?.time}</strong></p>
            <p className="mt-3 border-t border-slate-200 pt-3 font-display text-lg font-bold text-brand-700">Total: {money(paying?.total)}</p>
          </div>
        </div>
      </Modal>
    </>
  )
}
