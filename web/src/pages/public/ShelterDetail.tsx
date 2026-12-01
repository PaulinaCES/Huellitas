import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Mail, MapPin, PawPrint, Phone } from 'lucide-react'
import { api } from '../../lib/api'
import { photoOrDefault } from '../../lib/format'
import type { AnyRecord } from '../../lib/types'
import { Badge, Card, ImageWithFallback, Loading, PhotoGallery } from '../../components/ui'

const FALLBACK = 'https://images.unsplash.com/photo-1450778869180-41d0601e046e?auto=format&fit=crop&w=1200&q=80'

export default function ShelterDetail() {
  const { id } = useParams()
  const [shelter, setShelter] = useState<AnyRecord | null>(null)

  useEffect(() => { api(`/public/shelters/${id}`).then(setShelter).catch(() => undefined) }, [id])
  if (!shelter) return <Loading />

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link to="/refugios" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-brand-700"><ArrowLeft size={16} /> Volver a refugios</Link>
      <Card className="overflow-hidden">
        <ImageWithFallback src={photoOrDefault(shelter.photos, FALLBACK)} alt={shelter.name} className="h-64 w-full sm:h-80" />
        <PhotoGallery photos={shelter.photos} alt={shelter.name} className="p-4 pb-0" />
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-3xl font-bold text-slate-900">{shelter.name}</h1>
            <Badge value={shelter.verification_status === 'approved' ? 'approved' : 'pending'} fallback={shelter.verification_status === 'approved' ? 'Verificado' : 'En verificación'} />
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500"><MapPin size={15} /> {shelter.address}, {shelter.city}</p>
          <p className="mt-5 max-w-3xl text-sm leading-relaxed text-slate-600">{shelter.description}</p>
          <div className="mt-6 flex flex-wrap gap-4 text-sm text-slate-600">
            {shelter.phone && <span className="flex items-center gap-2"><Phone size={15} className="text-brand-600" /> {shelter.phone}</span>}
            {shelter.email && <span className="flex items-center gap-2"><Mail size={15} className="text-brand-600" /> {shelter.email}</span>}
            <span className="flex items-center gap-2"><PawPrint size={15} className="text-brand-600" /> {shelter.animals.length} animales en adopción</span>
          </div>
        </div>
      </Card>
      <div className="mt-8">
        <h2 className="mb-4 font-display text-2xl font-bold text-slate-900">Animales en adopción</h2>
        {shelter.animals.length === 0 ? (
          <Card><p className="p-8 text-center text-sm text-slate-500">Este refugio no tiene animales publicados en este momento.</p></Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shelter.animals.map((animal: AnyRecord) => (
              <Link key={animal.id} to={`/adopciones/${animal.id}`} className="card overflow-hidden transition hover:-translate-y-1 hover:shadow-lg">
                <ImageWithFallback src={photoOrDefault(animal.photos, FALLBACK)} alt={animal.name} className="aspect-[4/3] w-full" />
                <div className="p-5">
                  <div className="flex items-center justify-between"><h3 className="font-display text-lg font-bold">{animal.name}</h3><Badge value={animal.species} /></div>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-500">{animal.description}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
