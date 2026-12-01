import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Heart, Plus } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { date, today } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, EmptyState, Field, Modal, PageHeader, SectionTitle, Table } from '../../components/ui'

const empty = { visit_date: today(), wellbeing: 'excelente', notes: '' }

export default function ShelterFollowups() {
  const [params] = useSearchParams()
  const adoptions = useApiData<AnyRecord[]>('/shelter/adoptions')
  const [adoptionId, setAdoptionId] = useState<number | null>(Number(params.get('adoption')) || null)
  const [detail, setDetail] = useState<AnyRecord | null>(null)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ ...empty })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!adoptionId) { setDetail(null); return }
    api<AnyRecord>(`/shelter/adoptions/${adoptionId}`).then(setDetail).catch(() => setDetail(null))
  }, [adoptionId])

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!adoptionId) return
    setSaving(true)
    setError('')
    try {
      await api(`/shelter/adoptions/${adoptionId}/followups`, { method: 'POST', body: {
        visit_date: form.visit_date, wellbeing: form.wellbeing, notes: form.notes || null,
      } })
      setDetail(await api<AnyRecord>(`/shelter/adoptions/${adoptionId}`))
      adoptions.reload()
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
      <PageHeader title="Seguimiento posterior" description="Registra visitas y bienestar de los animales ya adoptados."
        action={<Button onClick={() => setOpen(true)} disabled={!adoptionId} className="gap-2"><Plus size={17} /> Nuevo seguimiento</Button>} />
      {error && <div className="mb-4"><Alert type="error">{error}</Alert></div>}
      <Card className="mb-5 p-5">
        <Field label="Selecciona una adopción">
          <select className="input" value={adoptionId ?? ''} onChange={(e) => setAdoptionId(Number(e.target.value) || null)}>
            <option value="">Elige una adopción formalizada</option>
            {(adoptions.data ?? []).map((item) => <option key={item.id} value={item.id}>#{item.id} · {item.animal_name} · {item.adopter_name}</option>)}
          </select>
        </Field>
      </Card>
      {!adoptionId ? (
        <Card><EmptyState icon={<Heart size={26} />} title="Selecciona una adopción" description="Elige una adopción para consultar y registrar su seguimiento." /></Card>
      ) : !detail ? (
        <Card className="p-10 text-center text-slate-500">Cargando…</Card>
      ) : (
        <Card className="p-6">
          <SectionTitle title={`${detail.animal_name} con ${detail.adopter_name}`} description={`Entregado el ${date(detail.delivered_at)}`} />
          <Table rows={detail.followups ?? []} columns={[
            { key: 'date', label: 'Fecha', render: (row) => date(row.visit_date) },
            { key: 'wellbeing', label: 'Bienestar', render: (row) => <Badge value={row.wellbeing} /> },
            { key: 'notes', label: 'Notas', render: (row) => <span className="text-sm text-slate-600">{row.notes || '—'}</span> },
          ]} empty="Aún no hay visitas de seguimiento registradas." />
        </Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Registrar seguimiento"
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} loading={saving}>Guardar</Button></>}>
        <form onSubmit={save} className="space-y-4">
          {error && <Alert type="error">{error}</Alert>}
          <Field label="Fecha de visita" required><input type="date" className="input" value={form.visit_date} onChange={(e) => setForm({ ...form, visit_date: e.target.value })} required /></Field>
          <Field label="Bienestar del animal">
            <select className="input" value={form.wellbeing} onChange={(e) => setForm({ ...form, wellbeing: e.target.value })}>
              <option value="excelente">Excelente</option><option value="bueno">Bueno</option>
              <option value="regular">Regular</option><option value="preocupante">Preocupante</option>
            </select>
          </Field>
          <Field label="Notas"><textarea className="input min-h-24" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Condición del animal, adaptación al hogar, recomendaciones…" /></Field>
          <button type="submit" className="hidden" />
        </form>
      </Modal>
    </>
  )
}
