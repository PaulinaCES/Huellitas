import { PawPrint, Phone, Users } from 'lucide-react'
import { date } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Badge, Card, EmptyState, PageHeader, SearchBar } from '../../components/ui'
import { useState } from 'react'

export default function ClinicClients() {
  const [search, setSearch] = useState('')
  const { data: clients, loading } = useApiData<AnyRecord[]>('/clinic/clients')
  const rows = (clients ?? []).filter((client) =>
    client.name.toLowerCase().includes(search.toLowerCase()) || client.phone?.includes(search),
  )

  return (
    <>
      <PageHeader title="Clientes" description="Personas que han agendado citas en tu clínica." />
      <div className="mb-5"><SearchBar value={search} onChange={setSearch} placeholder="Buscar cliente o teléfono" /></div>
      {loading ? <Card className="p-10 text-center text-slate-500">Cargando…</Card> : rows.length === 0 ? (
        <Card><EmptyState icon={<Users size={26} />} title="No hay clientes" description="Cuando recibas tu primera reservación aparecerán aquí." /></Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((client) => (
            <Card key={client.user_id} className="p-5">
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-xl bg-brand-50 font-bold text-brand-700">{client.name.charAt(0)}</span>
                <div className="min-w-0">
                  <h2 className="truncate font-display font-bold text-slate-900">{client.name}</h2>
                  <p className="text-xs text-slate-500">{client.city || 'Sin ciudad'} · {client.appointments_count} citas</p>
                </div>
              </div>
              <div className="mt-4 space-y-1.5 text-sm text-slate-600">
                {client.phone && <p className="flex items-center gap-2"><Phone size={15} className="text-brand-600" /> {client.phone}</p>}
                <p className="text-xs text-slate-400">Última visita: {date(client.last_visit)}</p>
              </div>
              <div className="mt-4 border-t border-slate-100 pt-4">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500"><PawPrint size={14} /> Mascotas atendidas</p>
                <div className="flex flex-wrap gap-2">
                  {client.pets.map((pet: AnyRecord) => (
                    <span key={pet.id} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">{pet.name} · <Badge value={pet.species} /></span>
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  )
}
