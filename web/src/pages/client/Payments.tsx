import { CreditCard, RotateCcw } from 'lucide-react'
import { money, dateTime } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Card, PageHeader, StatCard, Table, Tabs } from '../../components/ui'
import { useState } from 'react'

export default function Payments() {
  const { data: payments, loading } = useApiData<AnyRecord[]>('/client/payments')
  const [tab, setTab] = useState('all')
  const rows = (payments ?? []).filter((item) => {
    if (tab === 'paid') return item.status === 'succeeded'
    if (tab === 'refunds') return ['refunded', 'refund_pending'].includes(item.status)
    if (tab === 'failed') return item.status === 'failed'
    return true
  })
  const totalPaid = (payments ?? []).filter((p) => p.status === 'succeeded').reduce((sum, p) => sum + Number(p.amount), 0)
  const totalRefunded = (payments ?? []).filter((p) => p.status === 'refunded').reduce((sum, p) => sum + Number(p.amount), 0)

  return (
    <>
      <PageHeader title="Pagos y reembolsos" description="Historial completo de tus transacciones en Huellitas." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Total pagado" value={money(totalPaid)} icon={<CreditCard size={20} />} />
        <StatCard label="Total reembolsado" value={money(totalRefunded)} icon={<RotateCcw size={20} />} tone="amber" />
        <StatCard label="Transacciones" value={payments?.length ?? '—'} icon={<CreditCard size={20} />} tone="blue" />
      </div>
      <Alert type="info">Los pagos y reembolsos son simulados. Un reembolso aparece como completado únicamente cuando se confirma su operación.</Alert>
      <div className="mt-6">
        <Tabs active={tab} onChange={setTab} items={[
          { id: 'all', label: 'Todas', count: payments?.length ?? 0 },
          { id: 'paid', label: 'Exitosos' },
          { id: 'refunds', label: 'Reembolsos' },
          { id: 'failed', label: 'Fallidos' },
        ]} />
        {loading ? <Card className="p-10 text-center text-slate-500">Cargando…</Card> : (
          <Table rows={rows} columns={[
            { key: 'id', label: 'Folio', render: (row) => <span className="font-semibold text-slate-800">#{row.id}</span> },
            { key: 'service', label: 'Concepto', render: (row) => <div><p className="font-semibold">{row.service_name}</p><p className="text-xs text-slate-500">{row.clinic_name} · {row.pet_name}</p></div> },
            { key: 'created_at', label: 'Fecha', render: (row) => <span className="text-xs">{dateTime(row.created_at)}</span> },
            { key: 'amount', label: 'Monto', render: (row) => <span className="font-bold text-brand-700">{money(row.amount)}</span> },
            { key: 'reference', label: 'Referencia', render: (row) => <span className="text-xs text-slate-500">{row.provider_reference || '—'}</span> },
            { key: 'status', label: 'Estado', render: (row) => <Badge value={row.status} /> },
          ]} empty="No tienes transacciones en esta sección." />
        )}
      </div>
    </>
  )
}
