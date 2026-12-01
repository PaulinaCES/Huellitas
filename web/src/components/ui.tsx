import { useEffect } from 'react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { AlertCircle, CheckCircle2, Info, Loader2, PawPrint, Search, X } from 'lucide-react'
import { STATUS_LABELS } from '../lib/types'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
}

const buttonVariants: Record<string, string> = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm shadow-brand-600/20',
  secondary: 'bg-brand-50 text-brand-800 hover:bg-brand-100',
  danger: 'bg-rose-600 text-white hover:bg-rose-700',
  ghost: 'text-slate-600 hover:bg-slate-100',
  outline: 'border border-slate-300 bg-white text-slate-700 hover:border-brand-400 hover:text-brand-700',
}

const buttonSizes: Record<string, string> = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-5 py-3 text-sm',
}

export function Button({ variant = 'primary', size = 'md', loading, className = '', children, disabled, ...props }: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${buttonVariants[variant]} ${buttonSizes[size]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{children}</div>
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </div>
  )
}

const statTones: Record<string, string> = {
  teal: 'bg-brand-50 text-brand-700',
  amber: 'bg-amber-50 text-amber-700',
  rose: 'bg-rose-50 text-rose-700',
  violet: 'bg-violet-50 text-violet-700',
  blue: 'bg-blue-50 text-blue-700',
  green: 'bg-emerald-50 text-emerald-700',
}

export function StatCard({ label, value, icon, tone = 'teal', hint, className = '' }: {
  label: string
  value: ReactNode
  icon?: ReactNode
  tone?: keyof typeof statTones | string
  hint?: string
  className?: string
}) {
  return (
    <Card className={`p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
        </div>
        {icon && <div className={`grid size-11 shrink-0 place-items-center rounded-xl ${statTones[tone] ?? statTones.teal}`}>{icon}</div>}
      </div>
    </Card>
  )
}

const statusTones: Record<string, string> = {
  confirmed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  completed: 'bg-brand-50 text-brand-800 ring-brand-200',
  approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  finalized: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  succeeded: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  available: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  favorable: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  excelente: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  pending_payment: 'bg-amber-50 text-amber-700 ring-amber-200',
  pending_acceptance: 'bg-amber-50 text-amber-700 ring-amber-200',
  refund_pending: 'bg-orange-50 text-orange-700 ring-orange-200',
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  reviewing: 'bg-blue-50 text-blue-700 ring-blue-200',
  interview: 'bg-violet-50 text-violet-700 ring-violet-200',
  in_process: 'bg-blue-50 text-blue-700 ring-blue-200',
  found: 'bg-blue-50 text-blue-700 ring-blue-200',
  rejected: 'bg-rose-50 text-rose-700 ring-rose-200',
  refunded: 'bg-slate-100 text-slate-600 ring-slate-200',
  cancelled: 'bg-slate-100 text-slate-600 ring-slate-200',
  withdrawn: 'bg-slate-100 text-slate-600 ring-slate-200',
  closed: 'bg-slate-100 text-slate-600 ring-slate-200',
  failed: 'bg-rose-50 text-rose-700 ring-rose-200',
  payment_failed: 'bg-rose-50 text-rose-700 ring-rose-200',
  desfavorable: 'bg-rose-50 text-rose-700 ring-rose-200',
  suspended: 'bg-rose-50 text-rose-700 ring-rose-200',
  lost: 'bg-orange-50 text-orange-700 ring-orange-200',
  adopted: 'bg-brand-50 text-brand-800 ring-brand-200',
  submitted: 'bg-blue-50 text-blue-700 ring-blue-200',
}

export function Badge({ value, fallback }: { value: string | null | undefined; fallback?: string }) {
  if (!value) return <span className="text-slate-400">—</span>
  const tone = statusTones[value] ?? 'bg-slate-100 text-slate-600 ring-slate-200'
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${tone}`}>
      {fallback ?? STATUS_LABELS[value] ?? value}
    </span>
  )
}

export function Field({ label, children, hint, required }: { label: string; children: ReactNode; hint?: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="label">{label}{required && <span className="ml-1 text-rose-500">*</span>}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  )
}

export function Modal({ open, onClose, title, children, footer, wide }: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" onMouseDown={onClose}>
      <div
        className={`fade-in max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white shadow-2xl ${wide ? 'max-w-4xl' : 'max-w-xl'}`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="font-display text-lg font-bold text-slate-900">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-4">{footer}</div>}
      </div>
    </div>
  )
}

export function EmptyState({ title, description, action, icon }: { title: string; description?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
        {icon ?? <PawPrint size={26} />}
      </div>
      <h3 className="font-display font-bold text-slate-800">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Loading({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
      <Loader2 size={20} className="animate-spin text-brand-600" />
      {label}
    </div>
  )
}

export function Alert({ type = 'info', children }: { type?: 'info' | 'success' | 'error' | 'warning'; children: ReactNode }) {
  const styles = {
    info: 'border-blue-200 bg-blue-50 text-blue-800',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    error: 'border-rose-200 bg-rose-50 text-rose-800',
    warning: 'border-amber-200 bg-amber-50 text-amber-800',
  }
  const Icon = type === 'success' ? CheckCircle2 : type === 'error' || type === 'warning' ? AlertCircle : Info
  return (
    <div className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${styles[type]}`}>
      <Icon size={18} className="mt-0.5 shrink-0" />
      <div>{children}</div>
    </div>
  )
}

export function SearchBar({ value, onChange, placeholder = 'Buscar…' }: { value: string; onChange: (value: string) => void; placeholder?: string }) {
  return (
    <div className="relative w-full sm:w-72">
      <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input className="input pl-10" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  )
}

export type Column<T> = {
  key: string
  label: string
  render?: (row: T) => ReactNode
  className?: string
}

export function Table<T extends Record<string, any>>({ columns, rows, empty = 'No hay registros para mostrar.' }: {
  columns: Column<T>[]
  rows: T[]
  empty?: string
}) {
  if (!rows.length) return <Card><EmptyState title="Sin resultados" description={empty} /></Card>
  return (
    <div className="table-wrap">
      <table className="table">
        <thead><tr>{columns.map((column) => <th key={column.key} className={column.className}>{column.label}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={String(row.id ?? index)}>
              {columns.map((column) => (
                <td key={column.key} className={column.className}>
                  {column.render ? column.render(row) : (row[column.key] ?? '—')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Tabs({ items, active, onChange }: { items: { id: string; label: string; count?: number }[]; active: string; onChange: (id: string) => void }) {
  return (
    <div className="mb-5 flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => onChange(item.id)}
          className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${active === item.id ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          {item.label}
          {item.count !== undefined && <span className={`ml-2 rounded-full px-1.5 py-0.5 text-[11px] ${active === item.id ? 'bg-white/20' : 'bg-slate-200 text-slate-600'}`}>{item.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function ImageWithFallback({ src, alt, className = '' }: { src?: string; alt: string; className?: string }) {
  return (
    <div className={`group relative overflow-hidden bg-gradient-to-br from-brand-50 via-white to-sand-50 ${className}`}>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-brand-200">
        <PawPrint size={48} />
      </div>
      {src ? (
        <img
          src={src}
          alt={alt}
          className="relative size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          loading="lazy"
          onError={(e) => { e.currentTarget.style.display = 'none' }}
        />
      ) : null}
    </div>
  )
}

export function PhotoGallery({ photos, alt, className = '' }: { photos?: unknown; alt: string; className?: string }) {
  const list = Array.isArray(photos) ? photos.filter((item): item is string => typeof item === 'string' && item.length > 0) : []
  if (list.length < 2) return null
  return (
    <div className={`flex gap-2 ${className}`}>
      {list.slice(0, 4).map((src, index) => (
        <ImageWithFallback key={`${src}-${index}`} src={src} alt={`${alt} — foto ${index + 1}`} className="h-20 flex-1 rounded-xl" />
      ))}
    </div>
  )
}

export function SectionTitle({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 className="font-display text-lg font-bold text-slate-900">{title}</h2>
        {description && <p className="text-sm text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  )
}
