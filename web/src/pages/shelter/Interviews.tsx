import { useState } from 'react'
import type { FormEvent } from 'react'
import { CalendarDays, Plus } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { dateTime } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, EmptyState, Field, Modal, PageHeader, Table } from '../../components/ui'

const empty = { applicationId: '', scheduled_at: '', notes: '', outcome: 'Pendiente' }

export default function ShelterInterviews() {
  const interviews = useApiData<AnyRecord[]>('/shelter/interviews')
  const applications = useApiData<AnyRecord[]>('/shelter/applications')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ ...empty })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const activeApplications = (applications.data ?? []).filter((app) => !['rejected', 'finalized'].includes(app.status))

  async function save(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api('/shelter/interviews', { method: 'POST', body: {
        applicationId: Number(form.applicationId), scheduled_at: form.scheduled_at,
        notes: form.notes || null, outcome: form.outcome || null,
      } })
      interviews.reload()
      applications.reload()
      setOpen(false)
      setForm({ ...empty })
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  async function setOutcome(id: number, outcome: string) {
    try {
      await api(`/shelter/interviews/${id}`, { method: 'PATCH', body: { outcome } })
      interviews.reload()
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <>
      <PageHeader title="Entrevistas" description="Programa y documenta las entrevistas con solicitantes."
        action={<Button onClick={() => setOpen(true)} className="gap-2"><Plus size={17} /> Programar entrevista</Button>} />
      {error && <div className="mb-4"><Alert type="error">{error}</Alert></div>}
      {interviews.loading ? <Card className="p-10 text-center text-slate-500">Cargando…</Card> : !interviews.data?.length ? (
        <Card><EmptyState icon={<CalendarDays size={26} />} title="Sin entrevistas" description="Programa una entrevista para avanzar en el proceso de adopción." action={<Button onClick={() => setOpen(true)}>Programar entrevista</Button>} /></Card>
      ) : (
        <Table rows={interviews.data} columns={[
          { key: 'applicant', label: 'Solicitante', render: (row) => <div><p className="font-semibold">{row.applicant_name}</p><p className="text-xs text-slate-500">Por {row.animal_name}</p></div> },
          { key: 'date', label: 'Fecha', render: (row) => dateTime(row.scheduled_at) },
          { key: 'notes', label: 'Notas', render: (row) => <span className="text-xs text-slate-500">{row.notes || '—'}</span> },
          { key: 'status', label: 'Solicitud', render: (row) => <Badge value={row.application_status} /> },
          { key: 'outcome', label: 'Resultado', render: (row) => (
            <select className="input w-auto py-1.5 text-xs" value={row.outcome} onChange={(e) => setOutcome(row.id, e.target.value)}>
              <option value="Pendiente">Pendiente</option><option value="Favorable">Favorable</option><option value="Desfavorable">Desfavorable</option>
            </select>
          ) },
        ]} />
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Programar entrevista"
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} loading={saving}>Programar</Button></>}>
        <form onSubmit={save} className="space-y-4">
          {error && <Alert type="error">{error}</Alert>}
          {activeApplications.length === 0 ? <Alert type="warning">No hay solicitudes activas para entrevistar.</Alert> : (
            <Field label="Solicitud" required>
              <select className="input" value={form.applicationId} onChange={(e) => setForm({ ...form, applicationId: e.target.value })} required>
                <option value="">Selecciona una solicitud</option>
                {activeApplications.map((app) => <option key={app.id} value={app.id}>#{app.id} · {app.applicant_name} · {app.animal_name}</option>)}
              </select>
            </Field>
          )}
          <Field label="Fecha y hora" required><input type="datetime-local" className="input" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} required /></Field>
          <Field label="Resultado">
            <select className="input" value={form.outcome} onChange={(e) => setForm({ ...form, outcome: e.target.value })}>
              <option value="Pendiente">Pendiente</option><option value="Favorable">Favorable</option><option value="Desfavorable">Desfavorable</option>
            </select>
          </Field>
          <Field label="Notas"><textarea className="input min-h-20" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <button type="submit" className="hidden" />
        </form>
      </Modal>
    </>
  )
}
