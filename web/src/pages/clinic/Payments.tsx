import { useState } from 'react'
import { CheckCircle2, CreditCard } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { date, dateTime, money } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, PageHeader, StatCard, Table, Tabs } from '../../components/ui'

export default function ClinicPayments() {
  const { data: payments, loading, reload } = useApiData<AnyRecord[]>('/clinic/payments')
  const [tab, setTab] = useState('all')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<number | null>(null)

  const rows = (payments ?? []).filter((item) => {
    if (tab === 'paid') return item.status === 'succeeded'
    if (tab === 'pending') return item.status === 'refund_pending'
    if (tab === 'refunded') return item.status === 'refunded'
    return true
  })
  const paid = (payments ?? []).filter((p) => p.status === 'succeeded').reduce((sum, p) => sum + Number(p.amount), 0)
  const refunded = (payments ?? []).filter((p) => p.status === 'refunded').reduce((sum, p) => sum + Number(p.amount), 0)

  async function confirmRefund(id: number) {
    setBusy(id)
    setError('')
    try {
      await api(`/payments/${id}/confirm-refund`, { method: 'POST' })
      reload()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <PageHeader title="Pagos" description="Consulta los pagos de tus citas y confirma reembolsos pendientes." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Ingresos" value={money(paid)} icon={<CreditCard size={20} />} />
        <StatCard label="Reembolsos" value={money(refunded)} icon={<CheckCircle2 size={20} />} tone="amber" />
        <StatCard label="Movimientos" value={payments?.length ?? '—'} icon={<CreditCard size={20} />} tone="blue" />
      </div>
      {error && <div className="mb-4"><Alert type="error">{error}</Alert></div>}
      <Tabs active={tab} onChange={setTab} items={[
        { id: 'all', label: 'Todos', count: payments?.length ?? 0 },
        { id: 'paid', label: 'Exitosos' },
        { id: 'pending', label: 'Reembolsos pendientes' },
        { id: 'refunded', label: 'Reembolsados' },
      ]} />
      {loading ? <Card className="p-10 text-center text-slate-500">Cargando…</Card> : (
        <Table rows={rows} columns={[
          { key: 'id', label: 'Folio', render: (row) => <span className="font-semibold">#{row.id}</span> },
          { key: 'client', label: 'Cliente', render: (row) => <div><p className="font-semibold">{row.client_name}</p><p className="text-xs text-slate-500">{row.pet_name} · {row.service_name}</p></div> },
          { key: 'date', label: 'Cita', render: (row) => <span className="text-xs">{date(row.date)} · {row.time}</span> },
          { key: 'created', label: 'Registro', render: (row) => <span className="text-xs">{dateTime(row.created_at)}</span> },
          { key: 'amount', label: 'Monto', render: (row) => <span className="font-bold text-brand-700">{money(row.amount)}</span> },
          { key: 'status', label: 'Estado', render: (row) => <Badge value={row.status} /> },
          { key: 'actions', label: 'Acción', render: (row) => row.status === 'refund_pending' ? (
            <Button size="sm" variant="outline" loading={busy === row.id} onClick={() => confirmRefund(row.id)}>Confirmar reembolso</Button>
          ) : <span className="text-xs text-slate-400">{row.provider_reference ?? '—'}</span> },
        ]} empty="No hay pagos en esta sección." />
      )}
    </>
  )
}
