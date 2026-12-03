import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function ProtectedRoute({ role }: { role?: 'farmer' | 'specialist' | 'admin' }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="route-loading"><span className="spinner" />Checking your session</div>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (role && user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin' : user.role === 'specialist' ? '/specialist' : '/dashboard'} replace />
  return <Outlet />
}
