import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from '../api/client'
import { tokenStorage } from './tokenStorage'
import type { AdminMe, TokenResponse } from '../types'

interface AuthContextValue {
    admin: AdminMe | null
    loading: boolean
    login: (email: string, password: string) => Promise<void>
    logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
    const [admin, setAdmin] = useState<AdminMe | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (!tokenStorage.getAccess()) {
            setLoading(false)
            return
        }
        api
            .get<AdminMe>('/admin/me')
            .then((res) => setAdmin(res.data))
            .catch(() => {
                tokenStorage.clear()
                setAdmin(null)
            })
            .finally(() => setLoading(false))
    }, [])

    async function login(email: string, password: string) {
        const { data } = await api.post<TokenResponse>('/auth/login', { email, password })
        tokenStorage.set(data.accessToken, data.refreshToken)
        try {
            const me = await api.get<AdminMe>('/admin/me')
            setAdmin(me.data)
        } catch {
            tokenStorage.clear()
            setAdmin(null)
            throw new Error('NOT_ADMIN')
        }
    }

    async function logout() {
        const refreshToken = tokenStorage.getRefresh()
        if (refreshToken) {
            try {
                await api.post('/auth/logout', { refreshToken })
            } catch {
            }
        }
        tokenStorage.clear()
        setAdmin(null)
    }

    return (
        <AuthContext.Provider value={{ admin, loading, login, logout }}>{children}</AuthContext.Provider>
    )
}

export function useAuth() {
    const ctx = useContext(AuthContext)
    if (!ctx) throw new Error('useAuth musi być użyte wewnątrz AuthProvider')
    return ctx
}