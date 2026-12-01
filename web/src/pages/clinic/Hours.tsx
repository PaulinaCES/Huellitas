import { useEffect, useState } from 'react'
import { api, errorMessage } from '../../lib/api'
import { DAYS } from '../../lib/types'
import { useApiData } from '../../lib/useApiData'
import type { AnyRecord } from '../../lib/types'
import { Alert, Button, Card, PageHeader, SectionTitle } from '../../components/ui'

type HourRow = { day_of_week: number; open_time: string; close_time: string; slot_minutes: number; available: boolean }

export default function ClinicHours() {
  const { data: hours, reload } = useApiData<AnyRecord[]>('/clinic/hours')
  const [rows, setRows] = useState<HourRow[]>([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!hours) return
    setRows(Array.from({ length: 7 }, (_, day) => {
      const found = hours.find((hour) => Number(hour.day_of_week) === day)
      return found ? {
        day_of_week: day, open_time: found.open_time, close_time: found.close_time,
        slot_minutes: Number(found.slot_minutes), available: Boolean(found.available),
      } : { day_of_week: day, open_time: '09:00', close_time: '18:00', slot_minutes: 30, available: false }
    }))
  }, [hours])

  function update(day: number, patch: Partial<HourRow>) {
    setRows((current) => current.map((row) => row.day_of_week === day ? { ...row, ...patch } : row))
  }

  async function save() {
    setSaving(true)
    setMessage('')
    setError('')
    try {
      await api('/clinic/hours', { method: 'PUT', body: { hours: rows } })
      reload()
      setMessage('Los horarios se guardaron correctamente.')
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title="Horarios y disponibilidad" description="Configura los días y horarios en los que aceptas reservaciones." />
      {message && <div className="mb-4"><Alert type="success">{message}</Alert></div>}
      {error && <div className="mb-4"><Alert type="error">{error}</Alert></div>}
      <Card className="p-6">
        <SectionTitle title="Horario semanal" description="La duración de cada cita define los horarios disponibles." />
        <div className="space-y-3">
          {rows.map((row) => (
            <div key={row.day_of_week} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-100 p-3">
              <label className="flex w-32 items-center gap-2 text-sm font-semibold text-slate-700">
                <input type="checkbox" checked={row.available} onChange={(e) => update(row.day_of_week, { available: e.target.checked })} /> {DAYS[row.day_of_week]}
              </label>
              <div className="flex items-center gap-2">
                <input type="time" className="input w-32" value={row.open_time} disabled={!row.available} onChange={(e) => update(row.day_of_week, { open_time: e.target.value })} />
                <span className="text-slate-400">a</span>
                <input type="time" className="input w-32" value={row.close_time} disabled={!row.available} onChange={(e) => update(row.day_of_week, { close_time: e.target.value })} />
              </div>
              <div className="ml-auto flex items-center gap-2">
                <span className="text-xs text-slate-500">Cada</span>
                <select className="input w-24" value={row.slot_minutes} disabled={!row.available} onChange={(e) => update(row.day_of_week, { slot_minutes: Number(e.target.value) })}>
                  {[15, 20, 30, 45, 60].map((minutes) => <option key={minutes} value={minutes}>{minutes} min</option>)}
                </select>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6 flex justify-end"><Button onClick={save} loading={saving}>Guardar horarios</Button></div>
      </Card>
    </>
  )
}
