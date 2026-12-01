import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Heart, MapPin, Phone, Stethoscope } from 'lucide-react'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { money, photoOrDefault } from '../../lib/format'
import type { AnyRecord } from '../../lib/types'
import { Alert, Button, Card, EmptyState, ImageWithFallback, Loading, SearchBar } from '../../components/ui'

const FALLBACK = 'https://images.unsplash.com/photo-1628009368231-7bb7cfcb0def?auto=format&fit=crop&w=900&q=80'

export default function Clinics() {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(params.get('search') ?? '')
  const [city, setCity] = useState(params.get('city') ?? '')
  const [clinics, setClinics] = useState<AnyRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { user } = useAuth()
  const navigate = useNavigate()

  const load = () => {
    setLoading(true)
    const query = new URLSearchParams()
    if (search) query.set('search', search)
    if (city) query.set('city', city)
    setParams(query, { replace: true })
    api(`/public/clinics?${query.toString()}`)
      .then(setClinics)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    const timeout = setTimeout(load, 250)
    return () => clearTimeout(timeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, city])

  async function toggleFavorite(id: number) {
    if (!user) { navigate('/ingresar'); return }
    await api('/client/favorites', { method: 'POST', body: { targetType: 'clinic', targetId: id } })
    setClinics((rows) => rows.map((row) => row.id === id ? { ...row, is_favorite: !row.is_favorite } : row))
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-slate-900 sm:text-4xl">Clínicas veterinarias</h1>
        <p className="mt-2 text-slate-500">Explora clínicas verificadas, sus servicios y precios.</p>
      </div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <SearchBar value={search} onChange={setSearch} placeholder="Buscar por nombre o servicio" />
        <input className="input sm:w-64" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ciudad (ej. Ciudad de México)" />
      </div>
      {error && <div className="mb-4"><Alert type="error">{error}</Alert></div>}
      {loading ? <Loading /> : clinics.length === 0 ? (
        <Card><EmptyState icon={<Stethoscope size={26} />} title="No encontramos clínicas" description="Intenta con otros términos o sin filtro de ciudad." /></Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {clinics.map((clinic) => (
            <Card key={clinic.id} className="group overflow-hidden transition hover:-translate-y-1 hover:shadow-lg">
              <div className="relative">
                <ImageWithFallback src={photoOrDefault(clinic.photos, FALLBACK)} alt={clinic.name} className="aspect-[16/9] w-full" />
                <button
                  onClick={() => toggleFavorite(clinic.id)}
                  className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-white/90 text-slate-500 shadow-sm hover:text-rose-500"
                  title={clinic.is_favorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}
                >
                  <Heart size={18} className={clinic.is_favorite ? 'fill-rose-500 text-rose-500' : ''} />
                </button>
              </div>
              <div className="p-5">
                <h2 className="font-display text-lg font-bold text-slate-900">{clinic.name}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><MapPin size={13} /> {clinic.city}{clinic.state ? `, ${clinic.state}` : ''}</p>
                <p className="mt-3 line-clamp-2 min-h-10 text-sm text-slate-500">{clinic.description}</p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Consulta desde</p>
                    <p className="font-display text-lg font-bold text-brand-700">{money(clinic.min_price)}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => navigate(`/clinicas/${clinic.id}`)}>Ver perfil</Button>
                    <Button size="sm" onClick={() => navigate(`/cliente/reservar?clinic=${clinic.id}`)}>Reservar</Button>
                  </div>
                </div>
                {clinic.phone && <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-400"><Phone size={13} /> {clinic.phone}</p>}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
