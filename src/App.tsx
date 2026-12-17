import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './routes/ProtectedRoute'
import { Layout } from './components/Layout'
import { LoginPage } from './pages/LoginPage'

// El login va en el paquete inicial, porque es la primera pantalla. El resto
// de páginas se descarga la primera vez que se abre cada una (D4).
const AcceptInvitationPage = lazy(() => import('./pages/AcceptInvitationPage').then((m) => ({ default: m.AcceptInvitationPage })))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })))
const IncidentsListPage = lazy(() => import('./pages/IncidentsListPage').then((m) => ({ default: m.IncidentsListPage })))
const IncidentDetailPage = lazy(() => import('./pages/IncidentDetailPage').then((m) => ({ default: m.IncidentDetailPage })))
const IncidentsMapPage = lazy(() => import('./pages/IncidentsMapPage').then((m) => ({ default: m.IncidentsMapPage })))
const StatisticsPage = lazy(() => import('./pages/StatisticsPage').then((m) => ({ default: m.StatisticsPage })))
const UsersPage = lazy(() => import('./pages/UsersPage').then((m) => ({ default: m.UsersPage })))
const ClientMunicipalitiesPage = lazy(() => import('./pages/ClientMunicipalitiesPage').then((m) => ({ default: m.ClientMunicipalitiesPage })))
const PurgeBatchesPage = lazy(() => import('./pages/PurgeBatchesPage').then((m) => ({ default: m.PurgeBatchesPage })))

export default function App() {
  return (
    <AuthProvider>
      {/* Mientras llega una página pública, la pantalla queda en blanco un instante. */}
      <Suspense fallback={null}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/aceptar-invitacion" element={<AcceptInvitationPage />} />
          <Route path="/recuperar-contrasena" element={<ForgotPasswordPage />} />

          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route path="/incidencias" element={<IncidentsListPage />} />
            <Route path="/incidencias/:id" element={<IncidentDetailPage />} />
            <Route path="/mapa" element={<IncidentsMapPage />} />
            <Route path="/estadisticas" element={<StatisticsPage />} />
            <Route path="/usuarios" element={<UsersPage />} />
            <Route path="/municipios-cliente" element={<ClientMunicipalitiesPage />} />
            <Route path="/purga-anual" element={<PurgeBatchesPage />} />
            <Route path="/" element={<Navigate to="/incidencias" replace />} />
          </Route>

          <Route path="*" element={<Navigate to="/incidencias" replace />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  )
}