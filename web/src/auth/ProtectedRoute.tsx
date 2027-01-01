import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from './AuthContext'

export function ProtectedRoute({ children }: { children: ReactNode }) {
    const { admin, loading } = useAuth()
    if (loading) return null // spinner dołożymy w layoucie
    if (!admin) return <Navigate to="/login" replace />
    return <>{children}</>
}
