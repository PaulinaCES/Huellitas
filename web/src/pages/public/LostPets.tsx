import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MapPin, Phone, PlusCircle } from 'lucide-react'
import { api } from '../../lib/api'
import { date, photoOrDefault } from '../../lib/format'
import type { AnyRecord } from '../../lib/types'
import { Badge, Button, Card, EmptyState, ImageWithFallback, Loading, SearchBar } from '../../components/ui'

const FALLBACK = 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=900&q=80'

export default function LostPets() {
  const [status, setStatus] = useState('lost')
  const [city, setCity] = useState('')
  const [reports, setReports] = useState<AnyRecord[]>([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    setLoading(true)
    const timeout = setTimeout(() => {
      const query = new URLSearchParams({ status })
      if (city) query.set('city', city)
      api(`/public/lost-pets?${query.toString()}`).then(setReports).finally(() => setLoading(false))
    }, 200)
    return () => clearTimeout(timeout)
  }, [status, city])

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 sm:text-4xl">Mascotas perdidas</h1>
          <p className="mt-2 max-w-2xl text-slate-500">Consulta los reportes recientes y ayúdanos a reunir a estas mascotas con sus familias.</p>
        </div>
        <Button onClick={() => navigate('/cliente/reportes')} className="gap-2"><PlusCircle size={17} /> Reportar una mascota</Button>
      </div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <SearchBar value={city} onChange={setCity} placeholder="Filtrar por ciudad" />
        <div className="flex gap-2">
          <button onClick={() => setStatus('lost')} className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${status === 'lost' ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>Perdidas</button>
          <button onClick={() => setStatus('found')} className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${status === 'found' ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>Encontradas</button>
        </div>
      </div>
      {loading ? <Loading /> : reports.length === 0 ? (
        <Card><EmptyState title="No hay reportes" description="No encontramos reportes con esos filtros." /></Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {reports.map((report) => (
            <Card key={report.id} className="overflow-hidden">
              <div className="relative">
                <ImageWithFallback src={photoOrDefault([report.photo_url], FALLBACK)} alt={report.name} className="aspect-[16/9] w-full" />
                <span className="absolute left-3 top-3"><Badge value={report.status} /></span>
              </div>
              <div className="p-5">
                <h2 className="font-display text-lg font-bold text-slate-900">{report.name} <span className="text-sm font-medium text-slate-400">· {report.species === 'dog' ? 'Perro' : report.species === 'cat' ? 'Gato' : 'Otro'}</span></h2>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><MapPin size={13} /> {report.city || 'Ubicación no indicada'} · {date(report.last_seen_at)}</p>
                <p className="mt-3 line-clamp-2 text-sm text-slate-500">{report.description}</p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-sm font-semibold text-slate-600">{report.owner_name}</span>
                  {report.contact_phone && <a href={`tel:${report.contact_phone}`} className="flex items-center gap-1.5 rounded-xl bg-brand-50 px-3 py-2 text-xs font-bold text-brand-700"><Phone size={14} /> Contactar</a>}
                </div>
                {report.latitude && report.longitude && (
                  <iframe title="Ubicación del reporte" className="mt-4 h-40 w-full rounded-xl border-0" loading="lazy"
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${report.longitude - 0.008}%2C${report.latitude - 0.008}%2C${report.longitude + 0.008}%2C${report.latitude + 0.008}&layer=mapnik&marker=${report.latitude}%2C${report.longitude}`} />
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
      <p className="mt-8 text-center text-xs text-slate-400">
        ¿Es el dueño? <Link to="/cliente/reportes" className="font-semibold text-brand-700 hover:underline">Administra tus reportes desde tu espacio</Link>
      </p>
    </div>
  )
}
