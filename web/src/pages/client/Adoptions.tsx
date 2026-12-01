import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, HeartHandshake, Star } from 'lucide-react'
import { api } from '../../lib/api'
import { date } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Badge, Card, EmptyState, Modal, PageHeader, SectionTitle, Tabs } from '../../components/ui'

export default function ClientAdoptions() {
  const applications = useApiData<AnyRecord[]>('/adoptions/mine')
  const adoptions = useApiData<AnyRecord[]>('/adoptions/mine/adoptions')
  const [tab, setTab] = useState('applications')
  const [detail, setDetail] = useState<AnyRecord | null>(null)

  async function openDetail(id: number) {
    const data = await api<AnyRecord>(`/adoptions/${id}`)
    setDetail(data)
  }

  return (
    <>
      <PageHeader title="Mis adopciones" description="Sigue cada etapa de tus solicitudes y el bienestar de tus animales adoptados." />
      <Tabs active={tab} onChange={setTab} items={[
        { id: 'applications', label: 'Solicitudes', count: applications.data?.length ?? 0 },
        { id: 'adopted', label: 'Adopciones formalizadas', count: adoptions.data?.length ?? 0 },
      ]} />

      {tab === 'applications' ? (
        applications.data?.length === 0 ? (
          <Card><EmptyState icon={<HeartHandshake size={26} />} title="No tienes solicitudes" description="Explora los animales disponibles y envía tu solicitud." action={<Link to="/adopciones" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white">Ver adopciones</Link>} /></Card>
        ) : (
          <div className="space-y-4">
            {applications.data?.map((item) => (
              <Card key={item.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">Solicitud para {item.animal_name}</h2>
                    <p className="mt-1 text-sm text-slate-500">{item.shelter_name} · Enviada el {date(item.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-2"><Badge value={item.status} /><button onClick={() => openDetail(item.id)} className="rounded-xl bg-brand-50 px-3.5 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-100">Ver detalle</button></div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  {['submitted', 'reviewing', 'interview', 'approved', 'finalized'].map((stage, index) => {
                    const order = ['submitted', 'reviewing', 'interview', 'approved', 'finalized']
                    const done = order.indexOf(item.status) >= index
                    return <span key={stage} className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${done ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-400'}`}>{['Enviada', 'Revisión', 'Entrevista', 'Aprobada', 'Entrega'][index]}</span>
                  })}
                </div>
              </Card>
            ))}
          </div>
        )
      ) : (
        adoptions.data?.length === 0 ? (
          <Card><EmptyState title="Aún no hay adopciones formalizadas" description="Cuando un refugio apruebe y formalice tu solicitud, aparecerá aquí." /></Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {adoptions.data?.map((item) => (
              <Card key={item.id} className="p-6">
                <div className="flex items-center gap-3">
                  <span className="grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-700"><HeartHandshake size={22} /></span>
                  <div><h2 className="font-display text-lg font-bold">{item.animal_name}</h2><p className="text-xs text-slate-500">{item.shelter_name} · Entregado el {date(item.delivered_at)}</p></div>
                </div>
                <div className="mt-5 space-y-3">
                  <p className="text-sm font-semibold text-slate-700">Seguimiento posterior</p>
                  {item.followups.length === 0 ? <p className="text-sm text-slate-500">Aún no hay registros de seguimiento.</p> : item.followups.map((f: AnyRecord) => (
                    <div key={f.id} className="rounded-xl bg-slate-50 p-3 text-sm">
                      <div className="flex items-center justify-between"><span className="font-semibold text-slate-800">{date(f.visit_date)}</span><Badge value={f.wellbeing} /></div>
                      <p className="mt-1 text-slate-600">{f.notes || 'Sin notas'}</p>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        )
      )}

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail ? `Solicitud · ${detail.animal_name}` : ''}>
        {detail && (
          <div className="space-y-5 text-sm">
            <div className="flex items-center justify-between"><span className="text-slate-500">Estado</span><Badge value={detail.status} /></div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p><span className="text-slate-500">Refugio:</span> <strong>{detail.shelter_name}</strong></p>
              <p className="mt-1"><span className="text-slate-500">Mensaje:</span> {detail.message || '—'}</p>
              <p className="mt-1"><span className="text-slate-500">Experiencia:</span> {detail.experience || '—'}</p>
              <p className="mt-1"><span className="text-slate-500">Vivienda:</span> {detail.housing || '—'}</p>
            </div>
            <div>
              <SectionTitle title="Entrevistas" />
              {detail.interviews.length === 0 ? <p className="text-slate-500">Sin entrevistas registradas.</p> : detail.interviews.map((i: AnyRecord) => (
                <div key={i.id} className="mb-2 rounded-xl border border-slate-100 p-3">
                  <p className="flex items-center gap-2 font-semibold"><CalendarDays size={15} className="text-brand-600" /> {date(i.scheduled_at)} · {i.outcome}</p>
                  <p className="mt-1 text-slate-600">{i.notes || 'Sin notas'}</p>
                </div>
              ))}
            </div>
            <div>
              <SectionTitle title="Evaluaciones" />
              {detail.evaluations.length === 0 ? <p className="text-slate-500">Sin evaluaciones registradas.</p> : detail.evaluations.map((e: AnyRecord) => (
                <div key={e.id} className="mb-2 flex items-center justify-between rounded-xl border border-slate-100 p-3">
                  <span className="flex items-center gap-2"><Star size={15} className="text-amber-500" /> {e.score}/100</span>
                  <Badge value={e.result} />
                  <span className="text-xs text-slate-500">{e.notes}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}
