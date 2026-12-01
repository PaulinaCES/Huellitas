import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, FileText, Syringe } from 'lucide-react'
import { date } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Badge, Card, PageHeader, SectionTitle } from '../../components/ui'

export default function PetDetail() {
  const { id } = useParams()
  const { data: pet, loading } = useApiData<AnyRecord>(`/client/pets/${id}`)

  if (loading) return <Card className="p-10 text-center text-slate-500">Cargando…</Card>
  if (!pet) return <Card className="p-10 text-center text-slate-500">Mascota no encontrada.</Card>

  return (
    <>
      <Link to="/cliente/mascotas" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-brand-700"><ArrowLeft size={16} /> Volver a mis mascotas</Link>
      <PageHeader title={`Expediente de ${pet.name}`} description={`${pet.breed || 'Sin raza'} · ${pet.sex === 'female' ? 'Hembra' : pet.sex === 'male' ? 'Macho' : 'Sin especificar'}`} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <Card className="overflow-hidden">
            {pet.photo_url ? <img src={pet.photo_url} alt={pet.name} className="aspect-square w-full object-cover" /> : <div className="grid aspect-square place-items-center bg-brand-50 text-brand-300"><FileText size={64} /></div>}
            <div className="space-y-2 p-5 text-sm">
              <p><span className="text-slate-500">Nacimiento:</span> <strong className="text-slate-800">{date(pet.birth_date)}</strong></p>
              <p><span className="text-slate-500">Notas:</span> <strong className="text-slate-800">{pet.notes || 'Sin notas'}</strong></p>
            </div>
          </Card>
        </div>
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6">
            <SectionTitle title="Historial médico" description="Consultas, vacunas, tratamientos y procedimientos registrados por las clínicas." />
            {pet.records.length === 0 ? <p className="py-6 text-center text-sm text-slate-500">Aún no hay registros médicos.</p> : (
              <div className="space-y-3">
                {pet.records.map((record: AnyRecord) => (
                  <div key={record.id} className="rounded-xl border border-slate-100 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="grid size-9 place-items-center rounded-lg bg-brand-50 text-brand-700">
                          {record.type === 'vacuna' ? <Syringe size={17} /> : <FileText size={17} />}
                        </span>
                        <div><p className="font-semibold text-slate-800">{record.title}</p><p className="text-xs text-slate-500">{record.clinic_name || 'Clínica no indicada'}</p></div>
                      </div>
                      <div className="flex items-center gap-2"><Badge value={record.type} fallback={record.type} /><span className="text-xs text-slate-400">{date(record.record_date)}</span></div>
                    </div>
                    {record.description && <p className="mt-3 text-sm text-slate-600">{record.description}</p>}
                  </div>
                ))}
              </div>
            )}
          </Card>
          <Card className="p-6">
            <SectionTitle title="Historial de citas" />
            {pet.appointments.length === 0 ? <p className="py-6 text-center text-sm text-slate-500">Sin citas registradas.</p> : (
              <div className="space-y-2">
                {pet.appointments.map((item: AnyRecord) => (
                  <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm">
                    <span className="flex items-center gap-2 text-slate-700"><CalendarDays size={15} className="text-brand-600" /> {date(item.date)} · {item.service_name} · {item.clinic_name}</span>
                    <Badge value={item.status} />
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  )
}
