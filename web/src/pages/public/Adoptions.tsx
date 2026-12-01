import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { HeartHandshake, MapPin } from 'lucide-react'
import { api } from '../../lib/api'
import { photoOrDefault } from '../../lib/format'
import type { AnyRecord } from '../../lib/types'
import { Badge, Card, EmptyState, ImageWithFallback, Loading, SearchBar } from '../../components/ui'

const FALLBACK = 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=900&q=80'

export default function Adoptions() {
  const [params] = useSearchParams()
  const [tab, setTab] = useState<'available' | 'completed'>(params.get('tab') === 'realizadas' ? 'completed' : 'available')
  const [search, setSearch] = useState('')
  const [species, setSpecies] = useState('')
  const [animals, setAnimals] = useState<AnyRecord[]>([])
  const [completed, setCompleted] = useState<AnyRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    const timeout = setTimeout(() => {
      const query = new URLSearchParams()
      if (search) query.set('search', search)
      if (species) query.set('species', species)
      const endpoint = tab === 'available' ? `/public/animals?${query.toString()}` : `/public/adoptions/completed?${query.toString()}`
      api<AnyRecord[]>(endpoint)
        .then((rows) => { if (tab === 'available') setAnimals(rows); else setCompleted(rows) })
        .finally(() => setLoading(false))
    }, 250)
    return () => clearTimeout(timeout)
  }, [search, species, tab])

  const rows = tab === 'available' ? animals : completed

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-slate-900 sm:text-4xl">Adopciones responsables</h1>
        <p className="mt-2 max-w-2xl text-slate-500">Conoce a los animales que esperan una familia y celebra a quienes ya encontraron hogar.</p>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        <button onClick={() => setTab('available')} className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${tab === 'available' ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}>
          En adopción
        </button>
        <button onClick={() => setTab('completed')} className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${tab === 'completed' ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}>
          Adopciones realizadas
        </button>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <SearchBar value={search} onChange={setSearch} placeholder="Buscar por nombre o característica" />
        <select className="input sm:w-52" value={species} onChange={(e) => setSpecies(e.target.value)}>
          <option value="">Todas las especies</option>
          <option value="dog">Perros</option>
          <option value="cat">Gatos</option>
        </select>
      </div>

      {loading ? <Loading /> : rows.length === 0 ? (
        <Card><EmptyState icon={<HeartHandshake size={26} />} title={tab === 'available' ? 'No hay animales con esos filtros' : 'No hay adopciones realizadas con esos filtros'} description="Prueba con otra búsqueda o vuelve más tarde." /></Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {rows.map((animal) => (
            tab === 'available' ? (
              <Link key={animal.id} to={`/adopciones/${animal.id}`} className="group card overflow-hidden transition hover:-translate-y-1 hover:shadow-lg">
                <div className="relative">
                  <ImageWithFallback src={photoOrDefault(animal.photos, FALLBACK)} alt={animal.name} className="aspect-square w-full" />
                  <span className="absolute left-3 top-3"><Badge value={animal.species} /></span>
                </div>
                <div className="p-4">
                  <h2 className="font-display text-lg font-bold text-slate-900 group-hover:text-brand-700">{animal.name} <span className="text-sm font-medium text-slate-400">· {animal.approximate_age || 'Edad desconocida'}</span></h2>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><MapPin size={13} /> {animal.shelter_name}</p>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-500">{animal.description}</p>
                </div>
              </Link>
            ) : (
              <div key={`adopted-${animal.id}`} className="card overflow-hidden">
                <div className="relative">
                  <ImageWithFallback src={photoOrDefault(animal.photos, FALLBACK)} alt={animal.name} className="aspect-square w-full" />
                  <span className="absolute left-3 top-3"><Badge value={animal.species} /></span>
                  <span className="absolute right-3 top-3 rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">Adoptado</span>
                </div>
                <div className="p-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">{animal.name} <span className="text-sm font-medium text-slate-400">· {animal.approximate_age || 'Edad desconocida'}</span></h2>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><MapPin size={13} /> {animal.shelter_name}</p>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-500">{animal.description}</p>
                </div>
              </div>
            )
          ))}
        </div>
      )}
    </div>
  )
}
