import { useState } from 'react'
import { CreditCard, Receipt, RotateCcw } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { date, dateTime, money } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, Modal, PageHeader, StatCard, Table, Tabs } from '../../components/ui'

export default function AdminTransactions() {
  const [status, setStatus] = useState('')
  const [detail, setDetail] = useState<AnyRecord | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { data: transactions, loading, reload } = useApiData<AnyRecord[]>(`/admin/transactions${status ? `?status=${status}` : ''}`)

  const paid = (transactions ?? []).filter((p) => p.status === 'succeeded').reduce((sum, p) => sum + Number(p.amount), 0)
  const pending = (transactions ?? []).filter((p) => p.status === 'refund_pending').reduce((sum, p) => sum + Number(p.amount), 0)
  const refunded = (transactions ?? []).filter((p) => p.status === 'refunded').reduce((sum, p) => sum + Number(p.amount), 0)

  async function confirmRefund(id: number) {
    setBusy(true)
    setError('')
    try {
      await api(`/payments/${id}/confirm-refund`, { method: 'POST' })
      setDetail(null)
      reload()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Transacciones" description="Consulta pagos y reembolsos de todas las reservaciones." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Ingresos del filtro" value={money(paid)} icon={<CreditCard size={20} />} />
        <StatCard label="Reembolsos pendientes" value={money(pending)} icon={<RotateCcw size={20} />} tone="amber" />
        <StatCard label="Reembolsos completados" value={money(refunded)} icon={<Receipt size={20} />} tone="blue" />
      </div>
      {error && <div className="mb-4"><Alert type="error">{error}</Alert></div>}
      <Tabs active={status} onChange={setStatus} items={[
        { id: '', label: 'Todas' },
        { id: 'succeeded', label: 'Exitosos' },
        { id: 'refund_pending', label: 'Reembolso pendiente' },
        { id: 'refunded', label: 'Reembolsados' },
        { id: 'failed', label: 'Fallidos' },
      ]} />
      {loading ? <Card className="p-10 text-center text-slate-500">Cargando…</Card> : (
        <Table rows={transactions ?? []} columns={[
          { key: 'id', label: 'Folio', render: (row) => <span className="font-semibold">#{row.id}</span> },
          { key: 'client', label: 'Cliente', render: (row) => <div><p className="font-semibold">{row.client_name}</p><p className="text-xs text-slate-500">{row.client_email}</p></div> },
          { key: 'service', label: 'Concepto', render: (row) => <div><p>{row.service_name}</p><p className="text-xs text-slate-500">{row.clinic_name} · {row.pet_name}</p></div> },
          { key: 'date', label: 'Cita', render: (row) => <span className="text-xs">{date(row.date)} · {row.time}</span> },
          { key: 'amount', label: 'Monto', render: (row) => <span className="font-bold text-brand-700">{money(row.amount)}</span> },
          { key: 'status', label: 'Estado', render: (row) => <Badge value={row.status} /> },
          { key: 'action', label: 'Acción', render: (row) => <Button size="sm" variant="outline" onClick={() => setDetail(row)}>Ver detalle</Button> },
        ]} empty="No hay transacciones en este estado." />
      )}

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail ? `Transacción #${detail.id}` : ''}
        footer={detail?.status === 'refund_pending' ? (
          <>
            <Button variant="ghost" onClick={() => setDetail(null)}>Cerrar</Button>
            <Button onClick={() => confirmRefund(detail.id)} loading={busy}>Confirmar reembolso</Button>
          </>
        ) : <Button variant="ghost" onClick={() => setDetail(null)}>Cerrar</Button>}>
        {detail && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between"><span className="text-slate-500">Estado</span><Badge value={detail.status} /></div>
            <div className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
              <p><span className="text-slate-500">Cliente:</span> <strong>{detail.client_name}</strong></p>
              <p><span className="text-slate-500">Correo:</span> <strong>{detail.client_email}</strong></p>
              <p><span className="text-slate-500">Clínica:</span> <strong>{detail.clinic_name}</strong></p>
              <p><span className="text-slate-500">Servicio:</span> <strong>{detail.service_name}</strong></p>
              <p><span className="text-slate-500">Mascota:</span> <strong>{detail.pet_name}</strong></p>
              <p><span className="text-slate-500">Cita:</span> <strong>{date(detail.date)} a las {detail.time}</strong></p>
              <p><span className="text-slate-500">Referencia:</span> <strong>{detail.provider_reference || '—'}</strong></p>
              <p><span className="text-slate-500">Registro:</span> <strong>{dateTime(detail.created_at)}</strong></p>
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <span className="font-semibold text-slate-700">Monto</span>
              <span className="font-display text-2xl font-bold text-brand-700">{money(detail.amount)}</span>
            </div>
            {detail.status === 'refund_pending' && <Alert type="warning">La confirmación simula la respuesta del proveedor. El reembolso se completará al confirmarla.</Alert>}
          </div>
        )}
      </Modal>
    </>
  )
}
