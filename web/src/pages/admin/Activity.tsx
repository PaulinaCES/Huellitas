import { ClipboardList } from 'lucide-react'
import { dateTime } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Badge, Card, EmptyState, PageHeader, Table } from '../../components/ui'

export default function AdminActivity() {
  const { data: logs, loading } = useApiData<AnyRecord[]>('/admin/logs')

  return (
    <>
      <PageHeader title="Actividad administrativa" description="Registro de acciones realizadas por la administración." />
      {loading ? <Card className="p-10 text-center text-slate-500">Cargando…</Card> : !logs?.length ? (
        <Card><EmptyState icon={<ClipboardList size={26} />} title="Sin actividad" description="Las decisiones y acciones administrativas aparecerán aquí." /></Card>
      ) : (
        <Table rows={logs} columns={[
          { key: 'id', label: 'Folio', render: (row) => <span className="font-semibold text-slate-500">#{row.id}</span> },
          { key: 'action', label: 'Acción', render: (row) => <span className="font-semibold text-slate-800">{row.action}</span> },
          { key: 'admin', label: 'Administrador', render: (row) => <div><p className="font-semibold">{row.admin_name}</p><p className="text-xs text-slate-500">{row.admin_email}</p></div> },
          { key: 'entity', label: 'Tipo', render: (row) => <Badge value={row.target_type} fallback={row.target_type} /> },
          { key: 'detail', label: 'Detalle', render: (row) => <span className="text-sm text-slate-600">{row.details || '—'}</span> },
          { key: 'date', label: 'Fecha', render: (row) => <span className="text-xs">{dateTime(row.created_at)}</span> },
        ]} empty="No hay registros." />
      )}
    </>
  )
}
