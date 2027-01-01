import axios from 'axios'
import type { AxiosError, AxiosRequestConfig } from 'axios'
import { tokenStorage } from '../auth/tokenStorage'
import type { TokenResponse } from '../types'

export const api = axios.create({
    baseURL: '/api',
})

api.interceptors.request.use((config) => {
    const token = tokenStorage.getAccess()
    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})

let refreshing: Promise<string | null> | null = null

async function refreshAccessToken(): Promise<string | null> {
    const refreshToken = tokenStorage.getRefresh()
    if (!refreshToken) return null
    try {
        // surowe axios (bez interceptorów), żeby nie wpaść w pętlę
        const { data } = await axios.post<TokenResponse>('/api/auth/refresh', { refreshToken })
        tokenStorage.set(data.accessToken, data.refreshToken)
        return data.accessToken
    } catch {
        tokenStorage.clear()
        return null
    }
}

api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
        const original = error.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined
        const isAuthCall = original?.url?.includes('/auth/')
        if (error.response?.status === 401 && original && !original._retry && !isAuthCall) {
            original._retry = true
            if (!refreshing) {
                refreshing = refreshAccessToken().finally(() => {
                    refreshing = null
                })
            }
            const newToken = await refreshing
            if (newToken) {
                original.headers = original.headers ?? {}
                ;(original.headers as Record<string, string>).Authorization = `Bearer ${newToken}`
                return api(original)
            }
        }
        return Promise.reject(error)
    },
)
