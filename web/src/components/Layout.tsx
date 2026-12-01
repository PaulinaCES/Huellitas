import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, BarChart3, Bell, CalendarDays, ChevronRight, ClipboardList, Clock, CreditCard, FileText, Heart,
  HeartHandshake, Home, Inbox, LayoutDashboard, LogOut, MapPin, Menu, PawPrint,
  PanelLeftClose, PanelLeftOpen, PlusCircle, ShieldCheck, Stethoscope, User, Users, X,
} from 'lucide-react'
import { useAuth } from '../lib/auth'
import { HOME_BY_ROLE, ROLE_LABELS } from '../lib/types'
import { Avatar } from './Avatar'
import type { Role } from '../lib/types'

const publicNav = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/clinicas', label: 'Clínicas veterinarias' },
  { to: '/adopciones', label: 'Adopciones' },
  { to: '/refugios', label: 'Refugios' },
  { to: '/mascotas-perdidas', label: 'Mascotas perdidas' },
]

type NavItem = { to: string; label: string; icon: ReactNode; end?: boolean }

const dashboardNav: Record<Role, NavItem[]> = {
  client: [
    { to: '/cliente', label: 'Resumen', icon: <LayoutDashboard size={18} />, end: true },
    { to: '/cliente/mascotas', label: 'Mis mascotas', icon: <PawPrint size={18} /> },
    { to: '/cliente/citas', label: 'Mis citas', icon: <CalendarDays size={18} /> },
    { to: '/cliente/pagos', label: 'Pagos y reembolsos', icon: <CreditCard size={18} /> },
    { to: '/cliente/adopciones', label: 'Adopciones', icon: <HeartHandshake size={18} /> },
    { to: '/cliente/favoritos', label: 'Favoritos', icon: <Heart size={18} /> },
    { to: '/cliente/reportes', label: 'Mascotas perdidas', icon: <MapPin size={18} /> },
    { to: '/cliente/perfil', label: 'Mi perfil', icon: <User size={18} /> },
  ],
  clinic: [
    { to: '/clinica', label: 'Resumen', icon: <LayoutDashboard size={18} />, end: true },
    { to: '/clinica/perfil', label: 'Mi clínica', icon: <Stethoscope size={18} /> },
    { to: '/clinica/servicios', label: 'Mis servicios y precios', icon: <ClipboardList size={18} /> },
    { to: '/clinica/horarios', label: 'Horarios', icon: <Clock size={18} /> },
    { to: '/clinica/agenda', label: 'Agenda', icon: <CalendarDays size={18} /> },
    { to: '/clinica/solicitudes', label: 'Solicitudes', icon: <Inbox size={18} /> },
    { to: '/clinica/expedientes', label: 'Expedientes', icon: <FileText size={18} /> },
    { to: '/clinica/clientes', label: 'Clientes', icon: <Users size={18} /> },
    { to: '/clinica/pagos', label: 'Pagos', icon: <CreditCard size={18} /> },
    { to: '/clinica/estadisticas', label: 'Estadísticas', icon: <BarChart3 size={18} /> },
  ],
  shelter: [
    { to: '/refugio', label: 'Resumen', icon: <LayoutDashboard size={18} />, end: true },
    { to: '/refugio/perfil', label: 'Mi refugio', icon: <Home size={18} /> },
    { to: '/refugio/animales', label: 'Mis animales', icon: <PawPrint size={18} /> },
    { to: '/refugio/publicaciones', label: 'Publicaciones', icon: <PlusCircle size={18} /> },
    { to: '/refugio/solicitudes', label: 'Solicitudes', icon: <Inbox size={18} /> },
    { to: '/refugio/entrevistas', label: 'Entrevistas', icon: <CalendarDays size={18} /> },
    { to: '/refugio/evaluaciones', label: 'Evaluaciones', icon: <ClipboardList size={18} /> },
    { to: '/refugio/adopciones', label: 'Adopciones', icon: <HeartHandshake size={18} /> },
    { to: '/refugio/seguimiento', label: 'Seguimiento', icon: <Heart size={18} /> },
    { to: '/refugio/estadisticas', label: 'Estadísticas', icon: <BarChart3 size={18} /> },
  ],
  admin: [
    { to: '/admin', label: 'Panel principal', icon: <LayoutDashboard size={18} />, end: true },
    { to: '/admin/usuarios', label: 'Usuarios', icon: <Users size={18} /> },
    { to: '/admin/verificaciones', label: 'Clínicas y refugios', icon: <ShieldCheck size={18} /> },
    { to: '/admin/transacciones', label: 'Transacciones', icon: <CreditCard size={18} /> },
    { to: '/admin/actividad', label: 'Actividad administrativa', icon: <ClipboardList size={18} /> },
  ],
}

function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className={`grid size-9 place-items-center rounded-xl ${light ? 'bg-white/15 text-white' : 'bg-brand-600 text-white'}`}>
        <PawPrint size={21} />
      </span>
      <span className={`font-display text-xl font-bold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>
        Huellitas<span className="text-brand-500">.</span>
      </span>
    </Link>
  )
}

export function PublicLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-lg">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Logo />
          <nav className="hidden items-center gap-1 lg:flex">
            {publicNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `rounded-xl px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-2 lg:flex">
            {user ? (
              <>
                <Link to={HOME_BY_ROLE[user.role]} className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-slate-100">
                  <Avatar size="sm" />
                  <span className="text-sm font-semibold text-slate-700">{user.name.split(' ')[0]}</span>
                </Link>
                <button onClick={async () => { await logout(); navigate('/') }} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100" title="Cerrar sesión">
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <>
                <Link to="/ingresar" className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">Iniciar sesión</Link>
                <Link to="/registrarse" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">Registrarse</Link>
              </>
            )}
          </div>
          <button className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(!open)} aria-label="Abrir menú">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        {open && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
            <nav className="flex flex-col gap-1">
              {publicNav.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setOpen(false)}
                  className={({ isActive }) => `rounded-xl px-3 py-2.5 text-sm font-semibold ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-700'}`}>
                  {item.label}
                </NavLink>
              ))}
              {user ? (
                <>
                  <Link to={HOME_BY_ROLE[user.role]} onClick={() => setOpen(false)} className="rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-700">Ir a mi espacio</Link>
                  <button onClick={async () => { await logout(); navigate('/') }} className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-700">Cerrar sesión</button>
                </>
              ) : (
                <>
                  <Link to="/ingresar" onClick={() => setOpen(false)} className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700">Iniciar sesión</Link>
                  <Link to="/registrarse" onClick={() => setOpen(false)} className="rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-700">Registrarse</Link>
                </>
              )}
            </nav>
          </div>
        )}
      </header>
      <main className="flex-1">{children}</main>
      <footer className="mt-16 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div>
            <Logo />
            <p className="mt-3 max-w-md text-sm text-slate-500">
              Conectamos propietarios, clínicas veterinarias y refugios para cuidar mejor a quienes no pueden hablar por sí mismos.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
            <Link to="/clinicas" className="hover:text-brand-700">Clínicas</Link>
            <Link to="/adopciones" className="hover:text-brand-700">Adopciones</Link>
            <Link to="/refugios" className="hover:text-brand-700">Refugios</Link>
            <Link to="/mascotas-perdidas" className="hover:text-brand-700">Mascotas perdidas</Link>
          </div>
        </div>
        <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} Huellitas · Hecho con cariño en México
        </div>
      </footer>
    </div>
  )
}

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, logout, homePath } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const [sidebarHidden, setSidebarHidden] = useState(() => localStorage.getItem('huellitas.sidebar') === 'hidden')
  if (!user) return null
  const items = dashboardNav[user.role]
  const canGoBack = location.pathname !== homePath

  function toggleSidebar() {
    if (window.innerWidth < 1024) { setOpen((v) => !v); return }
    setSidebarHidden((v) => {
      const next = !v
      localStorage.setItem('huellitas.sidebar', next ? 'hidden' : 'visible')
      return next
    })
  }

  const sidebar = (showDesktopClose = false) => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 px-5 py-5">
        <Logo />
        {showDesktopClose && (
          <button onClick={toggleSidebar} className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:inline-flex" title="Ocultar menú" aria-label="Ocultar menú">
            <PanelLeftClose size={18} />
          </button>
        )}
      </div>
      <div className="mx-4 mb-4 flex items-center gap-3 rounded-xl bg-brand-50 px-3 py-2.5">
        <Avatar editable />
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-brand-800">{user.name}</p>
          <p className="text-[11px] text-brand-700/80">{ROLE_LABELS[user.role]}</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setOpen(false)}
            className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/20' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
          >
            {item.icon}
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-1 border-t border-slate-200 p-3">
        <Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100">
          <Home size={18} /> Ver sitio público
        </Link>
        <button onClick={async () => { await logout(); navigate('/') }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50">
          <LogOut size={18} /> Salir del perfil
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {!sidebarHidden && <aside className="fixed inset-y-0 left-0 z-50 hidden w-64 border-r border-slate-200 bg-white lg:block">{sidebar(true)}</aside>}
      {sidebarHidden && (
        <button
          onClick={toggleSidebar}
          className="fixed left-0 top-1/2 z-40 hidden -translate-y-1/2 items-center gap-1 rounded-r-xl border border-l-0 border-slate-200 bg-white px-2 py-3 text-slate-500 shadow-sm hover:text-brand-700 lg:flex"
          title="Mostrar menú"
          aria-label="Mostrar menú"
        >
          <PanelLeftOpen size={18} />
          <ChevronRight size={14} />
        </button>
      )}
      {open && <div className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-white transition-transform lg:hidden ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <button onClick={() => setOpen(false)} className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X size={20} /></button>
        {sidebar(false)}
      </aside>
      <div className={`flex min-w-0 flex-1 flex-col transition-[padding] duration-200 ${sidebarHidden ? 'lg:pl-0' : 'lg:pl-64'}`}>
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setOpen((v) => !v)} aria-label="Abrir menú">
            {open ? <X size={21} /> : <Menu size={21} />}
          </button>
          <button onClick={toggleSidebar} className="hidden rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-brand-700 lg:inline-flex" title={sidebarHidden ? 'Mostrar menú' : 'Ocultar menú'} aria-label={sidebarHidden ? 'Mostrar menú' : 'Ocultar menú'}>
            {sidebarHidden ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
          </button>
          {canGoBack ? (
            <button onClick={() => window.history.length > 1 ? navigate(-1) : navigate(homePath)} className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900">
              <ArrowLeft size={17} /> <span className="hidden sm:inline">Regresar</span>
            </button>
          ) : (
            <div className="hidden text-sm text-slate-500 sm:block">
              Bienvenido de nuevo, <span className="font-semibold text-slate-800">{user.name}</span>
            </div>
          )}
          <div className="ml-auto flex items-center gap-2">
            {user.role === 'client' && (
              <Link to="/cliente/perfil" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100" title="Notificaciones y perfil"><Bell size={19} /></Link>
            )}
            <Link to={homePath} className="hidden rounded-xl px-3 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-50 sm:block">Mi espacio</Link>
            <Avatar editable />
          </div>
        </header>
        <main className="fade-in mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  )
}
