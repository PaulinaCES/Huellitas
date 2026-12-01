import { useEffect, useRef } from 'react'
import L from 'leaflet'
import type { AnyRecord } from '../lib/types'

type PlaceKind = 'clinic' | 'shelter'

function icon(color: string) {
  return L.divIcon({
    className: '',
    html: `<div style="width:18px;height:18px;border-radius:9999px;background:${color};border:3px solid white;box-shadow:0 4px 12px rgba(15,23,42,.35)"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -8],
  })
}

const clinicIcon = icon('#0d9488')
const shelterIcon = icon('#f59e0b')

function coordinates(row: AnyRecord): [number, number] | null {
  if (row.latitude == null || row.longitude == null || row.latitude === '' || row.longitude === '') return null
  const lat = Number(row.latitude)
  const lng = Number(row.longitude)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null
  return [lat, lng]
}

function popupContent(name: string, city: string | undefined, state: string | undefined, kind: PlaceKind, href: string) {
  const root = document.createElement('div')
  root.style.fontFamily = 'Nunito Sans, sans-serif'
  root.style.minWidth = '170px'

  const label = document.createElement('p')
  label.style.cssText = 'margin:0;font-size:11px;font-weight:700;color:#0f766e;text-transform:uppercase;letter-spacing:.04em'
  label.textContent = kind === 'clinic' ? 'Clínica' : 'Refugio'

  const title = document.createElement('p')
  title.style.cssText = 'margin:2px 0;font-size:14px;font-weight:800;color:#0f172a'
  title.textContent = name || 'Sin nombre'

  const locationText = [city, state].filter(Boolean).join(', ')
  if (locationText) {
    const location = document.createElement('p')
    location.style.cssText = 'margin:0 0 8px;font-size:12px;color:#64748b'
    location.textContent = locationText
    root.appendChild(location)
  } else {
    title.style.marginBottom = '8px'
  }

  const link = document.createElement('a')
  link.href = href
  link.textContent = 'Ver detalle →'
  link.style.cssText = 'font-size:12px;font-weight:700;color:#0f766e;text-decoration:none'

  root.prepend(title)
  root.prepend(label)
  root.appendChild(link)
  return root
}

export default function PlacesMap({ clinics = [], shelters = [], className = 'h-[420px]' }: {
  clinics?: AnyRecord[]
  shelters?: AnyRecord[]
  className?: string
}) {
  const el = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)

  useEffect(() => {
    if (!el.current || mapRef.current) return
    const map = L.map(el.current, { scrollWheelZoom: false }).setView([23.6345, -102.5528], 5)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 18,
    }).addTo(map)
    mapRef.current = map
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(el.current)
    const timer = setTimeout(() => map.invalidateSize(), 120)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const layer = L.layerGroup().addTo(map)
    const points: [number, number][] = []
    const add = (rows: AnyRecord[], kind: PlaceKind) => {
      for (const row of rows) {
        const point = coordinates(row)
        if (!point) continue
        points.push(point)
        const href = kind === 'clinic' ? `/clinicas/${row.id}` : `/refugios/${row.id}`
        L.marker(point, { icon: kind === 'clinic' ? clinicIcon : shelterIcon })
          .addTo(layer)
          .bindPopup(popupContent(String(row.name ?? ''), row.city, row.state, kind, href))
      }
    }
    add(clinics, 'clinic')
    add(shelters, 'shelter')
    if (points.length === 1) map.setView(points[0], 13)
    else if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [30, 30], maxZoom: 13 })
    return () => { layer.remove() }
  }, [clinics, shelters])

  return (
    <div className={`overflow-hidden rounded-2xl border border-slate-200 ${className}`}>
      <div ref={el} className="h-full w-full" />
    </div>
  )
}
