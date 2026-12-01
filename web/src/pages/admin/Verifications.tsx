import { useState } from 'react'
import { Check, FileText, ShieldCheck, X } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { date } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, EmptyState, Field, Modal, PageHeader, SectionTitle, Tabs } from '../../components/ui'

export default function AdminVerifications() {
  const [status, setStatus] = useState('pending')
  const { data: registrations, loading, reload } = useApiData<AnyRecord[]>(`/admin/registrations?status=${status}`)
  const [detail, setDetail] = useState<AnyRecord | null>(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function openDetail(type: string, id: number) {
    setError('')
    setNote('')
    try {
      setDetail(await api<AnyRecord>(`/admin/registrations/${type}/${id}`))
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  async function decide(decision: 'approved' | 'rejected') {
    if (!detail) return
    setBusy(true)
    setError('')
    try {
      await api(`/admin/registrations/${detail.type}/${detail.id}/decision`, { method: 'POST', body: { decision, note: note || null } })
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
      <PageHeader title="Clínicas y refugios" description="Revisa y decide sobre las solicitudes de registro." />
      {error && <div className="mb-4"><Alert type="error">{error}</Alert></div>}
      <Tabs active={status} onChange={setStatus} items={[
        { id: 'pending', label: 'Pendientes' },
        { id: 'approved', label: 'Aprobados' },
        { id: 'rejected', label: 'Rechazados' },
      ]} />
      {loading ? <Card className="p-10 text-center text-slate-500">Cargando…</Card> : !registrations?.length ? (
        <Card><EmptyState icon={<ShieldCheck size={26} />} title="Sin solicitudes" description="No hay registros en este estado." /></Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {registrations.map((item) => (
            <Card key={`${item.type}-${item.id}`} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">{item.name}</h2>
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">{item.type === 'clinic' ? 'Clínica veterinaria' : 'Refugio'}</p>
                </div>
                <Badge value={item.verification_status} />
              </div>
              <p className="mt-2 text-sm text-slate-500">{item.description || 'Sin descripción'}</p>
              <div className="mt-3 space-y-1 text-xs text-slate-500">
                <p>{item.city}{item.state ? `, ${item.state}` : ''}</p>
                <p>{item.email} · {item.phone || 'Sin teléfono'}</p>
                <p>Cuenta: {item.account_email} · {date(item.created_at)}</p>
              </div>
              {item.verification_note && <p className="mt-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Nota: {item.verification_note}</p>}
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="flex items-center gap-1.5 text-xs text-slate-500"><FileText size={14} /> {item.documents.length} documentos</span>
                <Button size="sm" variant="outline" onClick={() => openDetail(item.type, item.id)}>Revisar solicitud</Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail ? `Revisar · ${detail.name}` : ''} wide
        footer={detail && detail.verification_status === 'pending' ? (
          <>
            <Button variant="ghost" onClick={() => setDetail(null)}>Cancelar</Button>
            <Button variant="outline" onClick={() => decide('rejected')} loading={busy} className="gap-1.5"><X size={15} /> Rechazar</Button>
            <Button onClick={() => decide('approved')} loading={busy} className="gap-1.5"><Check size={15} /> Aprobar</Button>
          </>
        ) : <Button variant="ghost" onClick={() => setDetail(null)}>Cerrar</Button>}>
        {detail && (
          <form onSubmit={(event) => { event.preventDefault(); void decide('approved') }} className="space-y-5 text-sm">
            {error && <Alert type="error">{error}</Alert>}
            <div className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
              <p><span className="text-slate-500">Nombre:</span> <strong>{detail.name}</strong></p>
              <p><span className="text-slate-500">Correo:</span> <strong>{detail.email}</strong></p>
              <p><span className="text-slate-500">Teléfono:</span> <strong>{detail.phone || '—'}</strong></p>
              <p><span className="text-slate-500">Ubicación:</span> <strong>{detail.address || '—'}, {detail.city || '—'}</strong></p>
              <p><span className="text-slate-500">Cuenta:</span> <strong>{detail.account_email}</strong></p>
              <p><span className="text-slate-500">Estado:</span> <Badge value={detail.verification_status} /></p>
              <p className="sm:col-span-2"><span className="text-slate-500">Descripción:</span> {detail.description || '—'}</p>
            </div>
            <div>
              <SectionTitle title="Documentos presentados" />
              {detail.documents.length === 0 ? <p className="text-slate-500">No se adjuntaron documentos.</p> : (
                <ul className="space-y-2">
                  {detail.documents.map((doc: string, index: number) => (
                    <li key={`${doc}-${index}`} className="rounded-lg border border-slate-100 p-3">
                      {doc.startsWith('http') ? <a href={doc} target="_blank" rel="noreferrer" className="break-all text-brand-700 hover:underline">{doc}</a> : doc}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {detail.verification_status === 'pending' && (
              <Field label="Nota de revisión" hint="Se mostrará al solicitante junto a la decisión.">
                <textarea className="input min-h-20" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Observaciones sobre la documentación…" />
              </Field>
            )}
            {detail.verification_note && <Alert type="info">Nota previa: {detail.verification_note}</Alert>}
          </form>
        )}
      </Modal>
    </>
  )
}
