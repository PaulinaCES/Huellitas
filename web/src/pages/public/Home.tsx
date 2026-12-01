import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, CalendarCheck2, HeartHandshake, MapPin, PawPrint, Search, ShieldCheck, Stethoscope,
} from 'lucide-react'
import { api } from '../../lib/api'
import { money, photoOrDefault } from '../../lib/format'
import type { AnyRecord } from '../../lib/types'
import { Badge, Card, ImageWithFallback, Loading, StatCard } from '../../components/ui'

const DOG = 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=900&q=80'

export default function Home() {
  const [stats, setStats] = useState<AnyRecord | null>(null)
  const [animals, setAnimals] = useState<AnyRecord[]>([])
  const [clinics, setClinics] = useState<AnyRecord[]>([])
  const [shelters, setShelters] = useState<AnyRecord[]>([])
  const [search, setSearch] = useState('')

  useEffect(() => {
    void api('/public/stats').then(setStats).catch(() => undefined)
    void api('/public/animals').then((rows: AnyRecord[]) => setAnimals(rows.slice(0, 3))).catch(() => undefined)
    void api('/public/clinics').then((rows: AnyRecord[]) => setClinics(rows.slice(0, 3))).catch(() => undefined)
    void api('/public/shelters').then((rows: AnyRecord[]) => setShelters(rows.slice(0, 3))).catch(() => undefined)
  }, [])

  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 text-white">
        <div className="pointer-events-none absolute -right-32 -top-32 size-96 rounded-full bg-brand-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 left-1/4 size-80 rounded-full bg-sand-400/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide text-brand-100 ring-1 ring-white/20">
              <PawPrint size={14} /> Bienestar animal en México
            </span>
            <h1 className="mt-5 font-display text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
              Un lugar mejor para <span className="text-brand-300">cada huellita</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-brand-100/90 sm:text-lg">
              Encuentra clínicas veterinarias de confianza, reserva y paga tus citas en línea, y da un hogar responsable a animales que lo necesitan.
            </p>
            <form
              className="mt-8 flex max-w-xl flex-col gap-2 rounded-2xl bg-white p-2 shadow-xl sm:flex-row"
              onSubmit={(e) => { e.preventDefault(); window.location.href = `/clinicas?search=${encodeURIComponent(search)}` }}
            >
              <div className="flex flex-1 items-center gap-2 px-3 text-slate-500">
                <Search size={19} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Busca una clínica o refugio cerca de ti"
                  className="w-full bg-transparent py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400"
                />
              </div>
              <button type="submit" className="rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white hover:bg-brand-700">
                Buscar
              </button>
            </form>
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-sm text-brand-100/80">
              <span className="flex items-center gap-2"><ShieldCheck size={17} /> Establecimientos verificados</span>
              <span className="flex items-center gap-2"><HeartHandshake size={17} /> Adopciones responsables</span>
            </div>
          </div>
          <div className="relative hidden lg:block">
            <div className="absolute inset-0 rotate-3 rounded-[3rem] bg-white/10" />
            <img src={DOG} alt="Perro feliz" className="relative aspect-[4/4.3] w-full rounded-[3rem] object-cover shadow-2xl" />
            <Card className="absolute -bottom-6 -left-8 flex items-center gap-3 px-4 py-3 shadow-xl">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700"><CalendarCheck2 size={20} /></span>
              <div>
                <p className="text-xs font-semibold text-slate-500">Citas reservadas</p>
                <p className="font-display text-lg font-bold text-slate-900">{stats?.appointments ?? '—'}</p>
              </div>
            </Card>
            <Card className="absolute -right-4 top-8 flex items-center gap-3 px-4 py-3 shadow-xl">
              <span className="grid size-10 place-items-center rounded-xl bg-rose-50 text-rose-500"><HeartHandshake size={20} /></span>
              <div>
                <p className="text-xs font-semibold text-slate-500">Adopciones logradas</p>
                <p className="font-display text-lg font-bold text-slate-900">{stats?.adoptions ?? '—'}</p>
              </div>
            </Card>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link to="/clinicas" className="group block transition hover:-translate-y-1">
            <StatCard label="Clínicas verificadas" value={stats?.clinics ?? '—'} icon={<Stethoscope size={20} />} hint="Explorar clínicas →" className="h-full group-hover:border-brand-200 group-hover:shadow-md" />
          </Link>
          <Link to="/refugios" className="group block transition hover:-translate-y-1">
            <StatCard label="Refugios activos" value={stats?.shelters ?? '—'} icon={<ShieldCheck size={20} />} tone="blue" hint="Ver refugios →" className="h-full group-hover:border-brand-200 group-hover:shadow-md" />
          </Link>
          <Link to="/adopciones" className="group block transition hover:-translate-y-1">
            <StatCard label="Animales en adopción" value={stats?.animals ?? '—'} icon={<PawPrint size={20} />} tone="amber" hint="Conocer animales →" className="h-full group-hover:border-brand-200 group-hover:shadow-md" />
          </Link>
          <Link to="/adopciones?tab=realizadas" className="group block transition hover:-translate-y-1">
            <StatCard label="Adopciones realizadas" value={stats?.adoptions ?? '—'} icon={<HeartHandshake size={20} />} tone="green" hint="Ver historias →" className="h-full group-hover:border-brand-200 group-hover:shadow-md" />
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">Animales buscando hogar</h2>
            <p className="mt-1 text-sm text-slate-500">Cada uno tiene una historia y merece una oportunidad.</p>
          </div>
          <Link to="/adopciones" className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:text-brand-900">
            Ver todos <ArrowRight size={16} />
          </Link>
        </div>
        {animals.length === 0 ? <Loading /> : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {animals.map((animal) => (
              <Link key={animal.id} to={`/adopciones/${animal.id}`} className="group card overflow-hidden transition hover:-translate-y-1 hover:shadow-lg">
                <ImageWithFallback src={photoOrDefault(animal.photos, DOG)} alt={animal.name} className="aspect-[4/3] w-full" />
                <div className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-brand-700">{animal.name}</h3>
                    <Badge value={animal.species} />
                  </div>
                  <p className="mt-1 text-xs font-medium text-brand-700">{animal.shelter_name}</p>
                  <p className="mt-3 line-clamp-2 text-sm text-slate-500">{animal.description}</p>
                  <div className="mt-4 flex items-center gap-1.5 text-sm font-semibold text-brand-700">
                    Conocer más <ArrowRight size={15} className="transition group-hover:translate-x-1" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">¿Cómo funciona Huellitas?</h2>
          <p className="mt-1 text-sm text-slate-500">Todo en un mismo lugar, de forma sencilla y segura.</p>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              { icon: <Stethoscope size={22} />, title: 'Encuentra tu clínica', text: 'Consulta servicios, precios y horarios de clínicas verificadas cerca de ti.' },
              { icon: <CalendarCheck2 size={22} />, title: 'Reserva y paga en línea', text: 'Elige mascota, servicio y horario. Paga de forma segura al reservar.' },
              { icon: <HeartHandshake size={22} />, title: 'Adopta con confianza', text: 'Conoce animales rescatados y sigue cada etapa del proceso con su refugio.' },
            ].map((item, index) => (
              <Card key={item.title} className="p-6">
                <div className="flex items-center gap-3">
                  <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">{item.icon}</span>
                  <span className="font-display text-3xl font-bold text-slate-200">0{index + 1}</span>
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{item.text}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">Clínicas destacadas</h2>
            <p className="mt-1 text-sm text-slate-500">Atención profesional para tus compañeros de cuatro patas.</p>
          </div>
          <Link to="/clinicas" className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:text-brand-900">Ver todas <ArrowRight size={16} /></Link>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {clinics.map((clinic) => (
            <Link key={clinic.id} to={`/clinicas/${clinic.id}`} className="group card overflow-hidden transition hover:-translate-y-1 hover:shadow-lg">
              <ImageWithFallback src={photoOrDefault(clinic.photos, DOG)} alt={clinic.name} className="aspect-[16/9] w-full" />
              <div className="p-5">
                <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-brand-700">{clinic.name}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><MapPin size={13} /> {clinic.city} · Desde {money(clinic.min_price)}</p>
                <p className="mt-3 line-clamp-2 text-sm text-slate-500">{clinic.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-slate-50/80 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">Refugios que inspiran</h2>
              <p className="mt-1 text-sm text-slate-500">Organizaciones que rescatan, cuidan y buscan hogar para cada animal.</p>
            </div>
            <Link to="/refugios" className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:text-brand-900">Ver todos <ArrowRight size={16} /></Link>
          </div>
          {shelters.length > 0 && (
            <div className="grid gap-5 md:grid-cols-3">
              {shelters.map((shelter) => (
                <Link key={shelter.id} to={`/refugios/${shelter.id}`} className="group card overflow-hidden transition hover:-translate-y-1 hover:shadow-lg">
                  <ImageWithFallback src={photoOrDefault(shelter.photos, DOG)} alt={shelter.name} className="aspect-[16/9] w-full" />
                  <div className="p-5">
                    <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-brand-700">{shelter.name}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><MapPin size={13} /> {shelter.city}{shelter.state ? `, ${shelter.state}` : ''}</p>
                    <p className="mt-3 line-clamp-2 text-sm text-slate-500">{shelter.description}</p>
                    <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700"><PawPrint size={15} /> {shelter.animals_available ?? 0} animales disponibles</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <Card className="flex flex-col items-start justify-between gap-5 bg-brand-900 p-8 text-white sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-2xl font-bold">¿Viste una mascota perdida?</h2>
            <p className="mt-2 max-w-2xl text-sm text-brand-100">Publica un reporte con su ubicación para que más personas puedan ayudar a reunirlos.</p>
          </div>
          <Link to="/mascotas-perdidas" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-brand-800 hover:bg-brand-50">
            Ver reportes <ArrowRight size={16} />
          </Link>
        </Card>
      </section>
    </>
  )
}
