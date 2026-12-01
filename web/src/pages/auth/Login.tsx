import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, PawPrint } from 'lucide-react'
import { errorMessage } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { HOME_BY_ROLE } from '../../lib/types'
import { Alert, Button, Card, Field } from '../../components/ui'

export default function Login() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <Card className="p-8 text-center">
          <PawPrint size={36} className="mx-auto text-brand-600" />
          <h1 className="mt-4 font-display text-2xl font-bold">Ya tienes una sesión activa</h1>
          <Button className="mt-6" onClick={() => navigate(HOME_BY_ROLE[user.role])}>Ir a mi espacio <ArrowRight size={16} /></Button>
        </Card>
      </div>
    )
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const logged = await login(email, password)
      navigate(HOME_BY_ROLE[logged.role], { replace: true })
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:py-20">
      <div className="flex flex-col justify-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-brand-600 text-white"><PawPrint size={25} /></span>
        <h1 className="mt-6 font-display text-3xl font-bold text-slate-900 sm:text-4xl">Qué bueno verte de nuevo</h1>
        <p className="mt-3 max-w-md text-slate-500">Ingresa para administrar tus mascotas, citas, adopciones o tu establecimiento.</p>
        <div className="mt-8 space-y-3 text-sm text-slate-600">
          <p className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-brand-500" />Reserva y paga citas veterinarias en línea.</p>
          <p className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-brand-500" />Sigue tus solicitudes de adopción paso a paso.</p>
          <p className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-brand-500" />Administra tu clínica o refugio desde tu panel.</p>
        </div>
      </div>
      <Card className="p-7 sm:p-9">
        <h2 className="font-display text-2xl font-bold text-slate-900">Iniciar sesión</h2>
        <p className="mt-1 text-sm text-slate-500">Usa tu correo y contraseña para entrar.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {error && <Alert type="error">{error}</Alert>}
          <Field label="Correo electrónico" required>
            <input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" required />
          </Field>
          <Field label="Contraseña" required>
            <input className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={loading}>Ingresar</Button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          ¿Aún no tienes cuenta? <Link to="/registrarse" className="font-bold text-brand-700 hover:underline">Regístrate</Link>
        </p>
      </Card>
    </div>
  )
}
