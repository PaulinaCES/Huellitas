import { useState } from 'react'
import { Inbox } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { date, money } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, EmptyState, PageHeader } from '../../components/ui'

export default function ClinicRequests() {
  const { data: requests, loading, reload } = useApiData<AnyRecord[]>('/clinic/requests')
  const [error, setError] = useState('')

  async function decide(id: number, action: 'accept' | 'reject') {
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
      <PageHeader title="Solicitudes de reservación" description="Acepta o rechaza las citas que los clientes han pagado." />
      {error && <div className="mb-4"><Alert type="error">{error}</Alert></div>}
      {loading ? <Card className="p-10 text-center text-slate-500">Cargando…</Card> : !requests?.length ? (
        <Card><EmptyState icon={<Inbox size={26} />} title="Todo al día" description="No tienes solicitudes pendientes de respuesta." /></Card>
      ) : (
        <div className="space-y-4">
          {requests.map((item) => (
            <Card key={item.id} className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  {item.pet_photo ? <img src={item.pet_photo} alt={item.pet_name} className="size-16 rounded-xl object-cover" /> : <span className="grid size-16 place-items-center rounded-xl bg-brand-50 text-brand-600 text-2xl">🐾</span>}
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">{item.client_name} quiere agendar {item.service_name}</h2>
                    <p className="mt-1 text-sm text-slate-600">Mascota: <strong>{item.pet_name}</strong> · Teléfono: {item.client_phone}</p>
                    <p className="mt-1 text-sm font-semibold text-brand-700">{date(item.date)} a las {item.time} · {money(item.total)}</p>
                    {item.notes && <p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-600">Notas: {item.notes}</p>}
                  </div>
                </div>
                <Badge value={item.status} />
              </div>
              <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
                <Button variant="outline" onClick={() => decide(item.id, 'reject')}>Rechazar y reembolsar</Button>
                <Button onClick={() => decide(item.id, 'accept')}>Aceptar cita</Button>
              </div>
              <p className="mt-2 text-right text-[11px] text-slate-400">Al rechazar se inicia un reembolso completo del pago.</p>
            </Card>
          ))}
        </div>
      )}
    </>
  )
}
