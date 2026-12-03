import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from '../services/api'
import type { User } from '../types'

interface AuthValue { user: User | null; loading: boolean; login: (email: string, password: string) => Promise<User>; register: (name: string, email: string, password: string, notificationChannel: 'email' | 'sms', phone?: string) => Promise<{ user: User; notification: 'sent' | 'not_configured' | 'failed' }>; logout: () => Promise<void> }
const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => { api.get('/auth/me').then((r) => setUser(r.data.user)).catch(() => setUser(null)).finally(() => setLoading(false)) }, [])
  const login = useCallback(async (email: string, password: string) => { const { data } = await api.post('/auth/login', { email, password }); setUser(data.user); return data.user as User }, [])
  const register = useCallback(async (name: string, email: string, password: string, notificationChannel: 'email' | 'sms', phone?: string) => { const { data } = await api.post('/auth/register', { name, email, password, notificationChannel, phone }); setUser(data.user); return { user: data.user as User, notification: data.notification as 'sent' | 'not_configured' | 'failed' } }, [])
  const logout = useCallback(async () => { try { await api.post('/auth/logout') } finally { setUser(null) } }, [])
  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>
}
export function useAuth() { const value = useContext(AuthContext); if (!value) throw new Error('useAuth must be used inside AuthProvider'); return value }
