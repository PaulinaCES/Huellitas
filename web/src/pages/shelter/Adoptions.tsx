import { Link } from 'react-router-dom'
import { HeartHandshake, MapPin, Phone } from 'lucide-react'
import { date, photoOrDefault } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Badge, Card, EmptyState, ImageWithFallback, PageHeader } from '../../components/ui'

const FALLBACK = 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80'

export default function ShelterAdoptions() {
  const { data: adoptions, loading } = useApiData<AnyRecord[]>('/shelter/adoptions')

  return (
    <>
      <PageHeader title="Adopciones formalizadas" description="Historial de animales entregados a sus nuevas familias." />
      {loading ? <Card className="p-10 text-center text-slate-500">Cargando…</Card> : !adoptions?.length ? (
        <Card><EmptyState icon={<HeartHandshake size={26} />} title="Aún no hay adopciones" description="Formaliza una solicitud aprobada para registrar la entrega." action={<Link to="/refugio/solicitudes" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white">Ver solicitudes</Link>} /></Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {adoptions.map((adoption) => (
            <Card key={adoption.id} className="overflow-hidden">
              <ImageWithFallback src={photoOrDefault(adoption.animal_photos, FALLBACK)} alt={adoption.animal_name} className="aspect-[16/9] w-full" />
              <div className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-bold text-slate-900">{adoption.animal_name}</h2>
                  <Badge value="finalized" />
                </div>
                <p className="mt-1 text-sm text-slate-600">Adoptado por <strong>{adoption.adopter_name}</strong></p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><Phone size={13} /> {adoption.adopter_phone}</p>
                <p className="mt-1 text-xs text-slate-400">Entregado el {date(adoption.delivered_at)}</p>
                {adoption.notes && <p className="mt-3 rounded-lg bg-slate-50 p-2 text-xs text-slate-600">{adoption.notes}</p>}
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="flex items-center gap-1.5 text-xs text-slate-500"><MapPin size={13} /> {adoption.followups_count} seguimientos</span>
                  <Link to={`/refugio/seguimiento?adoption=${adoption.id}`} className="rounded-xl bg-brand-50 px-3 py-2 text-xs font-bold text-brand-700">Ver seguimiento</Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  )
}
