import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, MapPin, PawPrint } from 'lucide-react'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { photoOrDefault } from '../../lib/format'
import type { AnyRecord } from '../../lib/types'
import { Card, EmptyState, ImageWithFallback, Loading, SearchBar } from '../../components/ui'

const FALLBACK = 'https://images.unsplash.com/photo-1450778869180-41d0601e046e?auto=format&fit=crop&w=900&q=80'

export default function Shelters() {
  const [search, setSearch] = useState('')
  const [shelters, setShelters] = useState<AnyRecord[]>([])
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()

  useEffect(() => {
    setLoading(true)
    const timeout = setTimeout(() => {
      api(`/public/shelters?search=${encodeURIComponent(search)}`)
        .then(setShelters)
        .finally(() => setLoading(false))
    }, 250)
    return () => clearTimeout(timeout)
  }, [search])

  async function toggleFavorite(id: number) {
    if (!user) { window.location.href = '/ingresar'; return }
    await api('/client/favorites', { method: 'POST', body: { targetType: 'shelter', targetId: id } })
    setShelters((rows) => rows.map((row) => row.id === id ? { ...row, is_favorite: !row.is_favorite } : row))
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold text-slate-900 sm:text-4xl">Refugios</h1>
      <p className="mt-2 text-slate-500">Organizaciones que rescatan, rehabilitan y buscan hogares responsables.</p>
      <div className="mt-6"><SearchBar value={search} onChange={setSearch} placeholder="Buscar refugio o ciudad" /></div>
      {loading ? <Loading /> : shelters.length === 0 ? (
        <div className="mt-8"><Card><EmptyState title="No encontramos refugios" description="Prueba con otro término de búsqueda." /></Card></div>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {shelters.map((shelter) => (
            <Card key={shelter.id} className="overflow-hidden transition hover:-translate-y-1 hover:shadow-lg">
              <div className="relative">
                <ImageWithFallback src={photoOrDefault(shelter.photos, FALLBACK)} alt={shelter.name} className="aspect-[16/9] w-full" />
                <button onClick={() => toggleFavorite(shelter.id)} className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-white/90 text-slate-500 shadow-sm hover:text-rose-500">
                  <Heart size={18} className={shelter.is_favorite ? 'fill-rose-500 text-rose-500' : ''} />
                </button>
              </div>
              <div className="p-5">
                <h2 className="font-display text-lg font-bold text-slate-900">{shelter.name}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><MapPin size={13} /> {shelter.city}{shelter.state ? `, ${shelter.state}` : ''}</p>
                <p className="mt-3 line-clamp-2 min-h-10 text-sm text-slate-500">{shelter.description}</p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-brand-700"><PawPrint size={16} /> {shelter.animals_available} disponibles</span>
                  <Link to={`/refugios/${shelter.id}`} className="rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700">Ver refugio</Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
