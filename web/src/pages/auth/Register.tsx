import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Building2, Heart, PawPrint, ShieldCheck } from 'lucide-react'
import { errorMessage } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { HOME_BY_ROLE } from '../../lib/types'
import type { Role } from '../../lib/types'
import { Alert, Button, Card, Field } from '../../components/ui'

const ROLES: { id: 'client' | 'clinic' | 'shelter'; label: string; description: string; icon: ReactNode }[] = [
  { id: 'client', label: 'Cliente', description: 'Tengo mascotas y quiero servicios veterinarios o adoptar.', icon: <Heart size={22} /> },
  { id: 'clinic', label: 'Clínica veterinaria', description: 'Represento a un establecimiento veterinario.', icon: <Building2 size={22} /> },
  { id: 'shelter', label: 'Refugio', description: 'Rescatamos animales y gestionamos adopciones.', icon: <ShieldCheck size={22} /> },
]

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [role, setRole] = useState<'client' | 'clinic' | 'shelter'>('client')
  const [form, setForm] = useState({
    name: '', email: '', password: '', phone: '', city: '', address: '', state: '', description: '', documents: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const user = await register({
        role,
        email: form.email,
        password: form.password,
        name: form.name,
        phone: form.phone || undefined,
        city: form.city || undefined,
        address: form.address || undefined,
        state: form.state || undefined,
        description: form.description || undefined,
        documents: role === 'client' ? undefined : form.documents.split('\n').map((line) => line.trim()).filter(Boolean),
      })
      navigate(HOME_BY_ROLE[user.role as Role], { replace: true })
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="mb-8 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-600 text-white"><PawPrint size={25} /></span>
        <h1 className="mt-5 font-display text-3xl font-bold text-slate-900">Crea tu cuenta</h1>
        <p className="mt-2 text-slate-500">Elige cómo quieres usar Huellitas.</p>
      </div>
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {ROLES.map((item) => (
          <button key={item.id} onClick={() => setRole(item.id)}
            className={`rounded-2xl border-2 p-4 text-left transition ${role === item.id ? 'border-brand-500 bg-brand-50' : 'border-slate-200 bg-white hover:border-brand-200'}`}>
            <span className={`grid size-10 place-items-center rounded-xl ${role === item.id ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'}`}>{item.icon}</span>
            <p className="mt-3 font-display font-bold text-slate-900">{item.label}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">{item.description}</p>
          </button>
        ))}
      </div>
      <Card className="p-7 sm:p-9">
        <form onSubmit={submit} className="space-y-5">
          {error && <Alert type="error">{error}</Alert>}
          {role !== 'client' && (
            <Alert type="info">Tu solicitud de registro quedará <strong>pendiente de verificación</strong>. Un administrador revisará tu información antes de activar tu perfil público.</Alert>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={role === 'client' ? 'Nombre completo' : 'Nombre del establecimiento'} required>
              <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </Field>
            <Field label="Correo electrónico" required>
              <input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </Field>
            <Field label="Contraseña" required hint="Mínimo 8 caracteres">
              <input type="password" className="input" minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            </Field>
            <Field label="Teléfono">
              <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="55 1234 5678" />
            </Field>
            <Field label="Ciudad">
              <input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Ciudad de México" />
            </Field>
            <Field label={role === 'client' ? 'Dirección' : 'Estado'}>
              <input className="input" value={role === 'client' ? form.address : form.state} onChange={(e) => setForm(role === 'client' ? { ...form, address: e.target.value } : { ...form, state: e.target.value })} />
            </Field>
          </div>
          {role !== 'client' && (
            <>
              <Field label="Dirección">
                <input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </Field>
              <Field label="Descripción">
                <textarea className="input min-h-20" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </Field>
              <Field label="Documentos (URLs, uno por línea)" hint="Cédula profesional, permisos o registro civil.">
                <textarea className="input min-h-20" value={form.documents} onChange={(e) => setForm({ ...form, documents: e.target.value })} placeholder="https://ejemplo.com/cedula.pdf" />
              </Field>
            </>
          )}
          <Button type="submit" size="lg" className="w-full" loading={loading}>Crear cuenta</Button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          ¿Ya tienes cuenta? <Link to="/ingresar" className="font-bold text-brand-700 hover:underline">Inicia sesión</Link>
        </p>
      </Card>
    </div>
  )
}
