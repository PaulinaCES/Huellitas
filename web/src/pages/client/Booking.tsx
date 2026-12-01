import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CalendarDays, Check, CreditCard, PawPrint, Stethoscope } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { date, money, today } from '../../lib/format'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Badge, Button, Card, Field, PageHeader } from '../../components/ui'

export default function Booking() {
  const [params] = useSearchParams()
  const clinics = useApiData<AnyRecord[]>('/public/clinics')
  const pets = useApiData<AnyRecord[]>('/client/pets')
  const [step, setStep] = useState(1)
  const [clinicId, setClinicId] = useState<number | null>(Number(params.get('clinic')) || null)
  const [serviceId, setServiceId] = useState<number | null>(Number(params.get('service')) || null)
  const [petId, setPetId] = useState<number | null>(null)
  const [dateValue, setDateValue] = useState(today())
  const [time, setTime] = useState('')
  const [slots, setSlots] = useState<string[]>([])
  const [notes, setNotes] = useState('')
  const [clinic, setClinic] = useState<AnyRecord | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState<AnyRecord | null>(null)

  useEffect(() => {
    if (!clinicId) return
    api(`/public/clinics/${clinicId}`).then(setClinic).catch(() => setClinic(null))
  }, [clinicId])

  useEffect(() => {
    setTime('')
    if (!clinicId || !dateValue) { setSlots([]); return }
    api<string[]>(`/public/clinics/${clinicId}/slots?date=${dateValue}`).then(setSlots).catch(() => setSlots([]))
  }, [clinicId, dateValue])

  const service = useMemo(() => clinic?.services?.find((item: AnyRecord) => item.id === serviceId), [clinic, serviceId])
  const pet = useMemo(() => pets.data?.find((item) => item.id === petId), [pets.data, petId])
  const selectedClinic = clinics.data?.find((item) => item.id === clinicId)

  async function confirm() {
    if (!clinicId || !petId || !serviceId || !time) return
    setBusy(true)
    setError('')
    try {
      const appointment = await api<AnyRecord>('/client/appointments', {
        method: 'POST',
        body: { clinicId, petId, serviceId, date: dateValue, time, notes: notes || undefined },
      })
      await api(`/client/appointments/${appointment.id}/pay`, { method: 'POST', body: {} })
      setSuccess(appointment)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  if (success) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <Card className="p-8 text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-emerald-50 text-emerald-600"><Check size={32} /></span>
          <h1 className="mt-5 font-display text-2xl font-bold text-slate-900">¡Reservación enviada!</h1>
          <p className="mt-2 text-sm text-slate-500">Tu pago fue aprobado y la clínica recibió la solicitud. Te avisaremos cuando la confirme.</p>
          <div className="mt-6 rounded-xl bg-slate-50 p-5 text-left text-sm">
            <p><span className="text-slate-500">Clínica:</span> <strong>{selectedClinic?.name}</strong></p>
            <p className="mt-1"><span className="text-slate-500">Servicio:</span> <strong>{service?.name}</strong></p>
            <p className="mt-1"><span className="text-slate-500">Mascota:</span> <strong>{pet?.name}</strong></p>
            <p className="mt-1"><span className="text-slate-500">Fecha y hora:</span> <strong>{date(dateValue)} a las {time}</strong></p>
            <p className="mt-1"><span className="text-slate-500">Total pagado:</span> <strong className="text-brand-700">{money(service?.price)}</strong></p>
          </div>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/cliente/citas" className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white">Ver mis citas</Link>
            <Link to="/clinicas" className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700">Explorar más clínicas</Link>
          </div>
        </Card>
      </div>
    )
  }

  const steps = ['Clínica', 'Mascota y servicio', 'Fecha y hora', 'Pago']

  return (
    <>
      <Link to="/cliente/citas" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-brand-700"><ArrowLeft size={16} /> Volver a mis citas</Link>
      <PageHeader title="Reservar cita veterinaria" description="Elige la clínica, tu mascota y el horario. Pagarás al confirmar." />
      <div className="mb-7 flex flex-wrap gap-2">
        {steps.map((label, index) => (
          <div key={label} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold ${step === index + 1 ? 'bg-brand-600 text-white' : step > index + 1 ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-500'}`}>
            <span className="grid size-5 place-items-center rounded-full bg-white/25">{step > index + 1 ? <Check size={13} /> : index + 1}</span>
            {label}
          </div>
        ))}
      </div>

      {error && <div className="mb-4"><Alert type="error">{error}</Alert></div>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {step === 1 && (
            <Card className="p-6">
              <h2 className="font-display text-lg font-bold">1. Selecciona una clínica</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {(clinics.data ?? []).map((item) => (
                  <button key={item.id} onClick={() => { setClinicId(item.id); setServiceId(null); setStep(2) }}
                    className={`rounded-xl border-2 p-4 text-left transition ${clinicId === item.id ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-brand-200'}`}>
                    <span className="flex items-center gap-2 font-bold text-slate-800"><Stethoscope size={17} className="text-brand-600" /> {item.name}</span>
                    <span className="mt-1 block text-xs text-slate-500">{item.city} · Desde {money(item.min_price)}</span>
                  </button>
                ))}
              </div>
            </Card>
          )}
          {step === 2 && (
            <Card className="p-6">
              <h2 className="font-display text-lg font-bold">2. Elige tu mascota y el servicio</h2>
              <div className="mt-5 space-y-5">
                <div>
                  <p className="label">Mascota</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(pets.data ?? []).map((item) => (
                      <button key={item.id} onClick={() => setPetId(item.id)}
                        className={`flex items-center gap-3 rounded-xl border-2 p-3 text-left transition ${petId === item.id ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-brand-200'}`}>
                        <span className="grid size-10 place-items-center rounded-xl bg-white text-brand-600"><PawPrint size={18} /></span>
                        <span><span className="block font-bold text-slate-800">{item.name}</span><span className="text-xs text-slate-500">{item.breed || 'Sin raza'}</span></span>
                      </button>
                    ))}
                  </div>
                  {(pets.data ?? []).length === 0 && <Alert type="warning">Primero registra una mascota para poder reservar.</Alert>}
                </div>
                <div>
                  <p className="label">Servicio en {clinic?.name}</p>
                  <div className="space-y-2">
                    {(clinic?.services ?? []).map((item: AnyRecord) => (
                      <button key={item.id} onClick={() => setServiceId(item.id)}
                        className={`flex w-full items-center justify-between rounded-xl border-2 px-4 py-3 text-left transition ${serviceId === item.id ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-brand-200'}`}>
                        <span><span className="block font-bold text-slate-800">{item.name}</span><span className="text-xs text-slate-500">{item.description}</span></span>
                        <span className="font-display font-bold text-brand-700">{money(item.price)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-6 flex justify-end">
                <Button disabled={!petId || !serviceId} onClick={() => setStep(3)}>Continuar <ArrowRight size={16} /></Button>
              </div>
            </Card>
          )}
          {step === 3 && (
            <Card className="p-6">
              <h2 className="font-display text-lg font-bold">3. Selecciona fecha y horario</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Field label="Fecha" required>
                  <input type="date" className="input" min={today()} value={dateValue} onChange={(e) => setDateValue(e.target.value)} />
                </Field>
                <Field label="Notas para la clínica">
                  <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Opcional" />
                </Field>
              </div>
              <div className="mt-5">
                <p className="label">Horarios disponibles</p>
                {slots.length === 0 ? (
                  <Alert type="warning">La clínica no tiene disponibilidad para esta fecha. Elige otro día.</Alert>
                ) : (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {slots.map((slot) => (
                      <button key={slot} onClick={() => setTime(slot)}
                        className={`rounded-xl border-2 px-2 py-2.5 text-sm font-semibold transition ${time === slot ? 'border-brand-500 bg-brand-600 text-white' : 'border-slate-200 text-slate-700 hover:border-brand-300'}`}>
                        {slot}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="mt-6 flex justify-between">
                <Button variant="ghost" onClick={() => setStep(2)}>Atrás</Button>
                <Button disabled={!time} onClick={() => setStep(4)}>Continuar <ArrowRight size={16} /></Button>
              </div>
            </Card>
          )}
          {step === 4 && (
            <Card className="p-6">
              <h2 className="font-display text-lg font-bold">4. Confirma y paga</h2>
              <Alert type="info">Pago del 100% simulado. No se almacenan datos bancarios.</Alert>
              <div className="mt-5 space-y-3 rounded-xl bg-slate-50 p-5 text-sm">
                <p className="flex justify-between"><span className="text-slate-500">Clínica</span> <strong>{clinic?.name}</strong></p>
                <p className="flex justify-between"><span className="text-slate-500">Mascota</span> <strong>{pet?.name}</strong></p>
                <p className="flex justify-between"><span className="text-slate-500">Servicio</span> <strong>{service?.name}</strong></p>
                <p className="flex justify-between"><span className="text-slate-500">Fecha</span> <strong>{date(dateValue)} · {time}</strong></p>
                <div className="flex justify-between border-t border-slate-200 pt-3 text-base"><span className="font-semibold">Total a pagar</span> <strong className="font-display text-xl text-brand-700">{money(service?.price)}</strong></div>
              </div>
              <div className="mt-6 flex justify-between">
                <Button variant="ghost" onClick={() => setStep(3)}>Atrás</Button>
                <Button onClick={confirm} loading={busy} className="gap-2"><CreditCard size={17} /> Pagar y reservar</Button>
              </div>
            </Card>
          )}
        </div>
        <Card className="h-fit p-6">
          <h3 className="font-display font-bold text-slate-900">Resumen</h3>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex items-center gap-2"><Stethoscope size={16} className="text-brand-600" /> <span className="text-slate-600">{selectedClinic?.name ?? 'Sin clínica'}</span></div>
            <div className="flex items-center gap-2"><PawPrint size={16} className="text-brand-600" /> <span className="text-slate-600">{pet?.name ?? 'Sin mascota'}</span></div>
            <div className="flex items-center gap-2"><CalendarDays size={16} className="text-brand-600" /> <span className="text-slate-600">{time ? `${date(dateValue)} · ${time}` : 'Sin horario'}</span></div>
            {service && <div className="flex items-center justify-between border-t border-slate-100 pt-3"><span className="text-slate-500">Total</span><Badge value="available" fallback={money(service.price)} /></div>}
          </div>
          <p className="mt-5 text-xs leading-relaxed text-slate-400">Si la clínica rechaza tu solicitud o tú cancelas, se realiza un reembolso completo del importe.</p>
        </Card>
      </div>
    </>
  )
}
