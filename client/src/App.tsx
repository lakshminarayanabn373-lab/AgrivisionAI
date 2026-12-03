import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './components/ProtectedRoute'
import { useAuth } from './context/AuthContext'
import { TranslationWidget } from './components/TranslationWidget'
import { ChatAssistantWidget } from './components/ChatAssistantWidget'

const LandingPage = lazy(() => import('./pages/PublicPages').then(module => ({ default: module.LandingPage })))
const InfoPage = lazy(() => import('./pages/PublicPages').then(module => ({ default: module.InfoPage })))
const LoginPage = lazy(() => import('./pages/AuthPages').then(module => ({ default: module.LoginPage })))
const RegisterPage = lazy(() => import('./pages/AuthPages').then(module => ({ default: module.RegisterPage })))
const DashboardPage = lazy(() => import('./pages/DashboardPage').then(module => ({ default: module.DashboardPage })))
const SpecialistDashboardPage = lazy(() => import('./pages/SpecialistDashboardPage').then(module => ({ default: module.SpecialistDashboardPage })))
const CropDoctorPage = lazy(() => import('./pages/CropDoctorPage').then(module => ({ default: module.CropDoctorPage })))
const AgriModulePage = lazy(() => import('./pages/AgriModulePage').then(module => ({ default: module.AgriModulePage })))
const AdminManagementPage = lazy(() => import('./pages/AdminManagementPage').then(module => ({ default: module.AdminManagementPage })))

function HomeRedirect() { const { user, loading } = useAuth(); if (loading) return <div className="route-loading"><span className="spinner" />Loading AgriVision</div>; return <Navigate to={user ? user.role === 'admin' ? '/admin' : user.role === 'specialist' ? '/specialist' : '/dashboard' : '/'} replace /> }

export default function App() {
  return <><Suspense fallback={<div className="route-loading"><span className="spinner" />Loading AgriVision</div>}><Routes>
    <Route path="/" element={<LandingPage />} />
    <Route path="/about" element={<InfoPage page="about" />} />
    <Route path="/features" element={<InfoPage page="features" />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route element={<ProtectedRoute role="farmer" />}><Route path="/dashboard" element={<DashboardPage />} /></Route>
    <Route element={<ProtectedRoute role="farmer" />}><Route path="/crop-doctor" element={<CropDoctorPage />} /></Route>
    <Route element={<ProtectedRoute role="farmer" />}>
      <Route path="/tools/assistant" element={<AgriModulePage module="assistant" />} />
      <Route path="/tools/weather" element={<AgriModulePage module="weather" />} />
      <Route path="/tools/market" element={<AgriModulePage module="market" />} />
      <Route path="/tools/schemes" element={<AgriModulePage module="schemes" />} />
      <Route path="/tools/soil" element={<AgriModulePage module="soil" />} />
      <Route path="/tools/recommendations" element={<AgriModulePage module="recommendations" />} />
      <Route path="/tools/irrigation" element={<AgriModulePage module="irrigation" />} />
      <Route path="/tools/iot" element={<AgriModulePage module="iot" />} />
      <Route path="/tools/farms" element={<AgriModulePage module="farms" />} />
      <Route path="/tools/community" element={<AgriModulePage module="community" />} />
      <Route path="/tools/marketplace" element={<AgriModulePage module="marketplace" />} />
      <Route path="/tools/price-prediction" element={<AgriModulePage module="price-prediction" />} />
      <Route path="/tools/reports" element={<AgriModulePage module="reports" />} />
      <Route path="/tools/notifications" element={<AgriModulePage module="notifications" />} />
    </Route>
    <Route element={<ProtectedRoute role="admin" />}><Route path="/admin" element={<DashboardPage admin />} /></Route>
    <Route element={<ProtectedRoute role="admin" />}>
      <Route path="/admin/users" element={<AdminManagementPage view="users" />} />
      <Route path="/admin/review" element={<AdminManagementPage view="review" />} />
      <Route path="/admin/community" element={<AdminManagementPage view="community" />} />
      <Route path="/admin/schemes" element={<AdminManagementPage view="schemes" />} />
      <Route path="/admin/crops" element={<AdminManagementPage view="crops" />} />
      <Route path="/admin/activity" element={<AdminManagementPage view="activity" />} />
      <Route path="/admin/reports" element={<AdminManagementPage view="reports" />} />
    </Route>
    <Route element={<ProtectedRoute role="specialist" />}><Route path="/specialist" element={<SpecialistDashboardPage />} /></Route>
    <Route path="/app" element={<HomeRedirect />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></Suspense><TranslationWidget /><ChatAssistantWidget /></>
}
