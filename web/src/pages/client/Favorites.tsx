import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, MapPin, PawPrint, Stethoscope, Trash2 } from 'lucide-react'
import { api } from '../../lib/api'
import { photoOrDefault } from '../../lib/format'
import type { AnyRecord } from '../../lib/types'
import { Badge, Card, EmptyState, ImageWithFallback, PageHeader, Tabs } from '../../components/ui'

export default function Favorites() {
  const [data, setData] = useState<{ clinics: AnyRecord[]; shelters: AnyRecord[]; animals: AnyRecord[] } | null>(null)
  const [tab, setTab] = useState('clinics')

  useEffect(() => { api('/client/favorites').then(setData).catch(() => undefined) }, [])

  async function remove(type: string, id: number) {
    await api(`/client/favorites/${type}/${id}`, { method: 'DELETE' })
    const key = type === 'clinic' ? 'clinics' : type === 'shelter' ? 'shelters' : 'animals'
    setData((current) => current ? { ...current, [key]: current[key].filter((item: AnyRecord) => item.id !== id) } : current)
  }

  const items = tab === 'clinics' ? data?.clinics ?? [] : tab === 'shelters' ? data?.shelters ?? [] : data?.animals ?? []

  return (
    <>
      <PageHeader title="Mis favoritos" description="Guarda las clínicas, refugios y animales que te interesan." />
      <Tabs active={tab} onChange={setTab} items={[
        { id: 'clinics', label: 'Clínicas', count: data?.clinics.length ?? 0 },
        { id: 'shelters', label: 'Refugios', count: data?.shelters.length ?? 0 },
        { id: 'animals', label: 'Animales', count: data?.animals.length ?? 0 },
      ]} />
      {items.length === 0 ? (
        <Card><EmptyState icon={<Heart size={26} />} title="No tienes favoritos en esta sección" description="Explora el sitio y guarda lo que te guste." action={<Link to="/" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white">Explorar Huellitas</Link>} /></Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const to = tab === 'clinics' ? `/clinicas/${item.id}` : tab === 'shelters' ? `/refugios/${item.id}` : `/adopciones/${item.id}`
            return (
              <Card key={item.id} className="overflow-hidden">
                <ImageWithFallback src={photoOrDefault(item.photos, 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80')} alt={item.name} className="aspect-[16/9] w-full" />
                <div className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display text-lg font-bold">{item.name}</h2>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><MapPin size={13} /> {item.city || 'Sin ciudad'}</p>
                    </div>
                    <button onClick={() => remove(tab === 'clinics' ? 'clinic' : tab === 'shelters' ? 'shelter' : 'animal', item.id)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={16} /></button>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    {tab === 'animals' ? <Badge value={item.status} /> : <span className="flex items-center gap-1.5 text-xs text-slate-500">{tab === 'clinics' ? <Stethoscope size={14} /> : <PawPrint size={14} />} Ver perfil</span>}
                    <Link to={to} className="rounded-xl bg-brand-50 px-3 py-2 text-xs font-bold text-brand-700">Ver más</Link>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </>
  )
}
