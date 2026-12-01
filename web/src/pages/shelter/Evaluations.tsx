import { useState } from 'react'
import type { FormEvent } from 'react'
import { ClipboardList, Plus, Star } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { date } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, EmptyState, Field, Modal, PageHeader, Table } from '../../components/ui'

const empty = { applicationId: '', score: 75, result: 'favorable', notes: '' }

export default function ShelterEvaluations() {
  const evaluations = useApiData<AnyRecord[]>('/shelter/evaluations')
  const applications = useApiData<AnyRecord[]>('/shelter/applications')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ ...empty })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const eligible = (applications.data ?? []).filter((app) => !['rejected', 'finalized'].includes(app.status))

  async function save(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api('/shelter/evaluations', { method: 'POST', body: {
        applicationId: Number(form.applicationId), score: Number(form.score),
        result: form.result, notes: form.notes || null,
      } })
      evaluations.reload()
      setOpen(false)
      setForm({ ...empty })
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title="Evaluaciones" description="Registra la valoración de cada solicitante antes de aprobar una adopción."
        action={<Button onClick={() => setOpen(true)} className="gap-2"><Plus size={17} /> Nueva evaluación</Button>} />
      {error && <div className="mb-4"><Alert type="error">{error}</Alert></div>}
      {evaluations.loading ? <Card className="p-10 text-center text-slate-500">Cargando…</Card> : !evaluations.data?.length ? (
        <Card><EmptyState icon={<ClipboardList size={26} />} title="Sin evaluaciones" description="Evalúa a los solicitantes para fundamentar tu decisión." action={<Button onClick={() => setOpen(true)}>Nueva evaluación</Button>} /></Card>
      ) : (
        <Table rows={evaluations.data} columns={[
          { key: 'applicant', label: 'Solicitante', render: (row) => <div><p className="font-semibold">{row.applicant_name}</p><p className="text-xs text-slate-500">Por {row.animal_name}</p></div> },
          { key: 'score', label: 'Puntaje', render: (row) => <span className="flex items-center gap-1.5 font-bold text-slate-800"><Star size={15} className="fill-amber-400 text-amber-400" /> {row.score}/100</span> },
          { key: 'result', label: 'Resultado', render: (row) => <Badge value={row.result} /> },
          { key: 'notes', label: 'Notas', render: (row) => <span className="text-xs text-slate-500">{row.notes || '—'}</span> },
          { key: 'date', label: 'Fecha', render: (row) => <span className="text-xs">{date(row.created_at)}</span> },
        ]} />
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Nueva evaluación"
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} loading={saving}>Guardar</Button></>}>
        <form onSubmit={save} className="space-y-4">
          {error && <Alert type="error">{error}</Alert>}
          {eligible.length === 0 ? <Alert type="warning">No hay solicitudes activas para evaluar.</Alert> : (
            <Field label="Solicitud" required>
              <select className="input" value={form.applicationId} onChange={(e) => setForm({ ...form, applicationId: e.target.value })} required>
                <option value="">Selecciona una solicitud</option>
                {eligible.map((app) => <option key={app.id} value={app.id}>#{app.id} · {app.applicant_name} · {app.animal_name}</option>)}
              </select>
            </Field>
          )}
          <Field label={`Puntaje: ${form.score}`}>
            <input type="range" min={0} max={100} className="w-full accent-brand-600" value={form.score} onChange={(e) => setForm({ ...form, score: Number(e.target.value) })} />
          </Field>
          <Field label="Resultado">
            <select className="input" value={form.result} onChange={(e) => setForm({ ...form, result: e.target.value })}>
              <option value="favorable">Favorable</option><option value="pendiente">Pendiente</option><option value="desfavorable">Desfavorable</option>
            </select>
          </Field>
          <Field label="Notas"><textarea className="input min-h-20" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <button type="submit" className="hidden" />
        </form>
      </Modal>
    </>
  )
}
