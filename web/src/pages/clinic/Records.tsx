import { useState } from 'react'
import type { FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { date } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, Field, Modal, PageHeader, SearchBar, Table } from '../../components/ui'

export default function ClinicRecords() {
  const [search, setSearch] = useState('')
  const path = `/clinic/records${search ? `?search=${encodeURIComponent(search)}` : ''}`
  const { data: records, loading, reload } = useApiData<AnyRecord[]>(path)
  const clients = useApiData<AnyRecord[]>('/clinic/clients')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ petId: '', type: 'consulta', title: '', description: '', record_date: new Date().toISOString().slice(0, 10) })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const pets = (clients.data ?? []).flatMap((client) => client.pets.map((pet: AnyRecord) => ({ ...pet, owner: client.name })))

  async function save(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api('/clinic/records', { method: 'POST', body: {
        petId: Number(form.petId), type: form.type, title: form.title,
        description: form.description || null, record_date: form.record_date,
      } })
      reload()
      setOpen(false)
      setForm({ petId: '', type: 'consulta', title: '', description: '', record_date: new Date().toISOString().slice(0, 10) })
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title="Expedientes" description="Registra consultas, vacunas y tratamientos de las mascotas atendidas."
        action={<Button onClick={() => setOpen(true)} className="gap-2"><Plus size={17} /> Nuevo registro</Button>} />
      <div className="mb-5"><SearchBar value={search} onChange={setSearch} placeholder="Buscar por mascota o cliente" /></div>
      {loading ? <Card className="p-10 text-center text-slate-500">Cargando…</Card> : (
        <Table rows={records ?? []} columns={[
          { key: 'date', label: 'Fecha', render: (row) => date(row.record_date) },
          { key: 'pet', label: 'Mascota', render: (row) => <div><p className="font-semibold">{row.pet_name}</p><p className="text-xs text-slate-500">{row.client_name}</p></div> },
          { key: 'type', label: 'Tipo', render: (row) => <Badge value={row.type} fallback={row.type} /> },
          { key: 'title', label: 'Registro', render: (row) => <div><p className="font-semibold">{row.title}</p><p className="text-xs text-slate-500 line-clamp-1">{row.description}</p></div> },
          { key: 'clinic', label: 'Registrado por', render: (row) => row.clinic_name ?? '—' },
        ]} empty="No hay registros que coincidan con la búsqueda." />
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Nuevo registro médico"
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} loading={saving}>Guardar registro</Button></>}>
        <form onSubmit={save} className="space-y-4">
          {error && <Alert type="error">{error}</Alert>}
          {pets.length === 0 ? <Alert type="warning">Aún no hay mascotas atendidas en tu clínica.</Alert> : (
            <Field label="Mascota" required>
              <select className="input" value={form.petId} onChange={(e) => setForm({ ...form, petId: e.target.value })} required>
                <option value="">Selecciona una mascota</option>
                {pets.map((pet) => <option key={pet.id} value={pet.id}>{pet.name} · {pet.owner}</option>)}
              </select>
            </Field>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tipo de registro" required>
              <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="consulta">Consulta</option><option value="vacuna">Vacuna</option>
                <option value="tratamiento">Tratamiento</option><option value="procedimiento">Procedimiento</option>
              </select>
            </Field>
            <Field label="Fecha" required><input type="date" className="input" value={form.record_date} onChange={(e) => setForm({ ...form, record_date: e.target.value })} required /></Field>
          </div>
          <Field label="Título" required><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ej. Vacuna antirrábica anual" required /></Field>
          <Field label="Descripción"><textarea className="input min-h-20" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <button type="submit" className="hidden" />
        </form>
      </Modal>
    </>
  )
}
