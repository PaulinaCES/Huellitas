import type { ReactNode } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { PublicLayout } from './components/Layout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { Card } from './components/ui'
import Home from './pages/public/Home'
import Clinics from './pages/public/Clinics'
import ClinicDetail from './pages/public/ClinicDetail'
import Adoptions from './pages/public/Adoptions'
import AnimalDetail from './pages/public/AnimalDetail'
import Shelters from './pages/public/Shelters'
import ShelterDetail from './pages/public/ShelterDetail'
import LostPets from './pages/public/LostPets'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import ClientDashboard from './pages/client/Dashboard'
import Pets from './pages/client/Pets'
import PetDetail from './pages/client/PetDetail'
import Appointments from './pages/client/Appointments'
import Booking from './pages/client/Booking'
import Payments from './pages/client/Payments'
import ClientAdoptions from './pages/client/Adoptions'
import Favorites from './pages/client/Favorites'
import ClientLostPets from './pages/client/LostPets'
import ClientProfile from './pages/client/Profile'
import ClinicDashboard from './pages/clinic/Dashboard'
import ClinicProfile from './pages/clinic/Profile'
import ClinicServices from './pages/clinic/Services'
import ClinicHours from './pages/clinic/Hours'
import ClinicAgenda from './pages/clinic/Agenda'
import ClinicRequests from './pages/clinic/Requests'
import ClinicRecords from './pages/clinic/Records'
import ClinicClients from './pages/clinic/Clients'
import ClinicPayments from './pages/clinic/Payments'
import ClinicStatistics from './pages/clinic/Statistics'
import ShelterDashboard from './pages/shelter/Dashboard'
import ShelterProfile from './pages/shelter/Profile'
import ShelterAnimals from './pages/shelter/Animals'
import ShelterPosts from './pages/shelter/Posts'
import ShelterApplications from './pages/shelter/Applications'
import ShelterInterviews from './pages/shelter/Interviews'
import ShelterEvaluations from './pages/shelter/Evaluations'
import ShelterAdoptions from './pages/shelter/Adoptions'
import ShelterFollowups from './pages/shelter/Followups'
import ShelterStatistics from './pages/shelter/Statistics'
import AdminDashboard from './pages/admin/Dashboard'
import AdminUsers from './pages/admin/Users'
import AdminVerifications from './pages/admin/Verifications'
import AdminTransactions from './pages/admin/Transactions'
import AdminActivity from './pages/admin/Activity'
import type { Role } from './lib/types'

function Public({ children }: { children: ReactNode }) {
  return <PublicLayout>{children}</PublicLayout>
}

function Protected({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  return <ProtectedRoute roles={roles}>{children}</ProtectedRoute>
}

function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24">
      <Card className="p-10 text-center">
        <p className="font-display text-6xl font-bold text-brand-200">404</p>
        <h1 className="mt-3 font-display text-2xl font-bold text-slate-900">No encontramos esta página</h1>
        <p className="mt-2 text-sm text-slate-500">Es posible que el enlace haya cambiado o que la página ya no exista.</p>
        <Link to="/" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
          <ArrowLeft size={16} /> Volver al inicio
        </Link>
      </Card>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Public><Home /></Public>} />
      <Route path="/clinicas" element={<Public><Clinics /></Public>} />
      <Route path="/clinicas/:id" element={<Public><ClinicDetail /></Public>} />
      <Route path="/adopciones" element={<Public><Adoptions /></Public>} />
      <Route path="/adopciones/:id" element={<Public><AnimalDetail /></Public>} />
      <Route path="/refugios" element={<Public><Shelters /></Public>} />
      <Route path="/refugios/:id" element={<Public><ShelterDetail /></Public>} />
      <Route path="/mascotas-perdidas" element={<Public><LostPets /></Public>} />
      <Route path="/ingresar" element={<Public><Login /></Public>} />
      <Route path="/registrarse" element={<Public><Register /></Public>} />

      <Route path="/cliente" element={<Protected roles={['client']}><ClientDashboard /></Protected>} />
      <Route path="/cliente/mascotas" element={<Protected roles={['client']}><Pets /></Protected>} />
      <Route path="/cliente/mascotas/:id" element={<Protected roles={['client']}><PetDetail /></Protected>} />
      <Route path="/cliente/citas" element={<Protected roles={['client']}><Appointments /></Protected>} />
      <Route path="/cliente/reservar" element={<Protected roles={['client']}><Booking /></Protected>} />
      <Route path="/cliente/pagos" element={<Protected roles={['client']}><Payments /></Protected>} />
      <Route path="/cliente/adopciones" element={<Protected roles={['client']}><ClientAdoptions /></Protected>} />
      <Route path="/cliente/favoritos" element={<Protected roles={['client']}><Favorites /></Protected>} />
      <Route path="/cliente/reportes" element={<Protected roles={['client']}><ClientLostPets /></Protected>} />
      <Route path="/cliente/perfil" element={<Protected roles={['client']}><ClientProfile /></Protected>} />

      <Route path="/clinica" element={<Protected roles={['clinic']}><ClinicDashboard /></Protected>} />
      <Route path="/clinica/perfil" element={<Protected roles={['clinic']}><ClinicProfile /></Protected>} />
      <Route path="/clinica/servicios" element={<Protected roles={['clinic']}><ClinicServices /></Protected>} />
      <Route path="/clinica/horarios" element={<Protected roles={['clinic']}><ClinicHours /></Protected>} />
      <Route path="/clinica/agenda" element={<Protected roles={['clinic']}><ClinicAgenda /></Protected>} />
      <Route path="/clinica/solicitudes" element={<Protected roles={['clinic']}><ClinicRequests /></Protected>} />
      <Route path="/clinica/expedientes" element={<Protected roles={['clinic']}><ClinicRecords /></Protected>} />
      <Route path="/clinica/clientes" element={<Protected roles={['clinic']}><ClinicClients /></Protected>} />
      <Route path="/clinica/pagos" element={<Protected roles={['clinic']}><ClinicPayments /></Protected>} />
      <Route path="/clinica/estadisticas" element={<Protected roles={['clinic']}><ClinicStatistics /></Protected>} />

      <Route path="/refugio" element={<Protected roles={['shelter']}><ShelterDashboard /></Protected>} />
      <Route path="/refugio/perfil" element={<Protected roles={['shelter']}><ShelterProfile /></Protected>} />
      <Route path="/refugio/animales" element={<Protected roles={['shelter']}><ShelterAnimals /></Protected>} />
      <Route path="/refugio/publicaciones" element={<Protected roles={['shelter']}><ShelterPosts /></Protected>} />
      <Route path="/refugio/solicitudes" element={<Protected roles={['shelter']}><ShelterApplications /></Protected>} />
      <Route path="/refugio/entrevistas" element={<Protected roles={['shelter']}><ShelterInterviews /></Protected>} />
      <Route path="/refugio/evaluaciones" element={<Protected roles={['shelter']}><ShelterEvaluations /></Protected>} />
      <Route path="/refugio/adopciones" element={<Protected roles={['shelter']}><ShelterAdoptions /></Protected>} />
      <Route path="/refugio/seguimiento" element={<Protected roles={['shelter']}><ShelterFollowups /></Protected>} />
      <Route path="/refugio/estadisticas" element={<Protected roles={['shelter']}><ShelterStatistics /></Protected>} />

      <Route path="/admin" element={<Protected roles={['admin']}><AdminDashboard /></Protected>} />
      <Route path="/admin/usuarios" element={<Protected roles={['admin']}><AdminUsers /></Protected>} />
      <Route path="/admin/verificaciones" element={<Protected roles={['admin']}><AdminVerifications /></Protected>} />
      <Route path="/admin/transacciones" element={<Protected roles={['admin']}><AdminTransactions /></Protected>} />
      <Route path="/admin/actividad" element={<Protected roles={['admin']}><AdminActivity /></Protected>} />

      <Route path="*" element={<Public><NotFound /></Public>} />
    </Routes>
  )
}
