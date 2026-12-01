import { useState } from 'react'
import type { FormEvent } from 'react'
import { Check, HeartHandshake, User, X } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { date, dateTime, today } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, EmptyState, Field, ImageWithFallback, Modal, PageHeader, SectionTitle, Tabs } from '../../components/ui'

const FALLBACK = 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80'

export default function ShelterApplications() {
  const [tab, setTab] = useState('all')
  const path = `/shelter/applications${tab === 'all' ? '' : `?status=${tab}`}`
  const { data: applications, loading, reload } = useApiData<AnyRecord[]>(path)
  const [detail, setDetail] = useState<AnyRecord | null>(null)
  const [finalizing, setFinalizing] = useState<AnyRecord | null>(null)
  const [form, setForm] = useState({ delivered_at: today(), notes: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function act(id: number, action: 'approve' | 'reject') {
    setError('')
    try {
      await api(`/shelter/applications/${id}/${action}`, { method: 'POST' })
      reload()
      if (detail) setDetail(await api<AnyRecord>(`/shelter/applications/${id}`))
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  async function changeStatus(id: number, status: string) {
    try {
      await api(`/shelter/applications/${id}/status`, { method: 'PATCH', body: { status } })
      reload()
      if (detail) setDetail(await api<AnyRecord>(`/shelter/applications/${id}`))
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  async function openDetail(id: number) {
    setError('')
    try {
      setDetail(await api<AnyRecord>(`/shelter/applications/${id}`))
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  async function finalize(event: FormEvent) {
    event.preventDefault()
    if (!finalizing) return
    setBusy(true)
    setError('')
    try {
      await api(`/shelter/applications/${finalizing.id}/finalize`, {
        method: 'POST', body: { delivered_at: form.delivered_at, notes: form.notes || null },
      })
      setFinalizing(null)
      reload()
      setDetail(null)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Solicitudes de adopción" description="Revisa, entrevista, evalúa y formaliza cada adopción." />
      {error && <div className="mb-4"><Alert type="error">{error}</Alert></div>}
      <Tabs active={tab} onChange={setTab} items={[
        { id: 'all', label: 'Todas' },
        { id: 'submitted', label: 'Enviadas' },
        { id: 'reviewing', label: 'En revisión' },
        { id: 'interview', label: 'En entrevista' },
        { id: 'approved', label: 'Aprobadas' },
        { id: 'finalized', label: 'Finalizadas' },
        { id: 'rejected', label: 'Rechazadas' },
      ]} />
      {loading ? <Card className="p-10 text-center text-slate-500">Cargando…</Card> : !applications?.length ? (
        <Card><EmptyState icon={<HeartHandshake size={26} />} title="No hay solicitudes" description="Cuando alguien solicite adoptar, aparecerá aquí." /></Card>
      ) : (
        <div className="space-y-4">
          {applications.map((item) => (
            <Card key={item.id} className="p-5">
              <div className="flex flex-wrap items-start gap-4">
                <ImageWithFallback src={item.animal_photos?.[0] ?? FALLBACK} alt={item.animal_name} className="size-20 shrink-0 rounded-xl" />
                <div className="min-w-56 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-slate-900">{item.animal_name}</h2>
                    <Badge value={item.status} />
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600"><User size={15} className="text-brand-600" /> {item.applicant_name} · {item.applicant_phone}</p>
                  <p className="mt-1 text-xs text-slate-400">{item.post_title} · Recibida el {date(item.created_at)}</p>
                  {item.message && <p className="mt-2 line-clamp-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-600">“{item.message}”</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => openDetail(item.id)}>Ver detalle</Button>
                  {['submitted', 'reviewing', 'interview'].includes(item.status) && (
                    <>
                      <Button variant="outline" size="sm" onClick={() => act(item.id, 'reject')} className="gap-1.5"><X size={15} /> Rechazar</Button>
                      <Button size="sm" onClick={() => act(item.id, 'approve')} className="gap-1.5"><Check size={15} /> Aprobar</Button>
                    </>
                  )}
                  {item.status === 'approved' && <Button size="sm" onClick={() => { setFinalizing(item); setForm({ delivered_at: today(), notes: '' }) }}>Formalizar entrega</Button>}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail ? `Solicitud #${detail.id} · ${detail.animal_name}` : ''} wide
        footer={detail && ['submitted', 'reviewing', 'interview'].includes(detail.status) ? (
          <>
            <Button variant="ghost" onClick={() => setDetail(null)}>Cerrar</Button>
            <select className="input w-auto" value={detail.status} onChange={(e) => changeStatus(detail.id, e.target.value)}>
              <option value="submitted">Enviada</option><option value="reviewing">En revisión</option><option value="interview">En entrevista</option>
            </select>
            <Button variant="outline" onClick={() => act(detail.id, 'reject')}>Rechazar</Button>
            <Button onClick={() => act(detail.id, 'approve')}>Aprobar</Button>
          </>
        ) : <Button variant="ghost" onClick={() => setDetail(null)}>Cerrar</Button>}>
        {detail && (
          <div className="space-y-6 text-sm">
            <div className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
              <p><span className="text-slate-500">Solicitante:</span> <strong>{detail.applicant_name}</strong></p>
              <p><span className="text-slate-500">Teléfono:</span> <strong>{detail.applicant_phone}</strong></p>
              <p><span className="text-slate-500">Ciudad:</span> <strong>{detail.applicant_city || '—'}</strong></p>
              <p><span className="text-slate-500">Estado:</span> <Badge value={detail.status} /></p>
              <p className="sm:col-span-2"><span className="text-slate-500">Mensaje:</span> {detail.message || '—'}</p>
              <p><span className="text-slate-500">Experiencia:</span> {detail.experience || '—'}</p>
              <p><span className="text-slate-500">Vivienda:</span> {detail.housing || '—'}</p>
            </div>
            <div>
              <SectionTitle title="Entrevistas" />
              {detail.interviews.length === 0 ? <p className="text-slate-500">Sin entrevistas registradas.</p> : detail.interviews.map((i: AnyRecord) => (
                <div key={i.id} className="mb-2 rounded-xl border border-slate-100 p-3">
                  <p className="font-semibold text-slate-800">{dateTime(i.scheduled_at)} · {i.outcome}</p>
                  <p className="mt-1 text-slate-600">{i.notes || 'Sin notas'}</p>
                </div>
              ))}
            </div>
            <div>
              <SectionTitle title="Evaluaciones" />
              {detail.evaluations.length === 0 ? <p className="text-slate-500">Sin evaluaciones registradas.</p> : detail.evaluations.map((e: AnyRecord) => (
                <div key={e.id} className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 p-3">
                  <span className="font-bold text-slate-800">{e.score}/100</span>
                  <Badge value={e.result} />
                  <span className="text-slate-600">{e.notes || '—'}</span>
                </div>
              ))}
            </div>
            {detail.adoption && <Alert type="success">Adopción formalizada el {date(detail.adoption.delivered_at)}.</Alert>}
          </div>
        )}
      </Modal>

      <Modal open={Boolean(finalizing)} onClose={() => setFinalizing(null)} title={`Formalizar adopción · ${finalizing?.animal_name ?? ''}`}
        footer={<><Button variant="ghost" onClick={() => setFinalizing(null)}>Cancelar</Button><Button onClick={finalize} loading={busy}>Formalizar</Button></>}>
        <form onSubmit={finalize} className="space-y-4">
          {error && <Alert type="error">{error}</Alert>}
          <Alert type="info">La adopción se marcará como finalizada, el animal como adoptado y la publicación se cerrará.</Alert>
          <Field label="Fecha de entrega" required><input type="date" className="input" value={form.delivered_at} onChange={(e) => setForm({ ...form, delivered_at: e.target.value })} required /></Field>
          <Field label="Notas"><textarea className="input min-h-20" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <button type="submit" className="hidden" />
        </form>
      </Modal>
    </>
  )
}
