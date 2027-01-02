import { api } from './client'
import type { AdminStats, AdminTrip, AdminTripDetail, AdminUser, AdminUserDetail, Page } from '../types'

export async function getStats(): Promise<AdminStats> {
    const { data } = await api.get<AdminStats>('/admin/stats')
    return data
}

export interface UsersQuery {
    q: string
    page: number
    size: number
    sort: string
}

export async function getUsers(params: UsersQuery): Promise<Page<AdminUser>> {
    const { data } = await api.get<Page<AdminUser>>('/admin/users', { params })
    return data
}

export async function getUser(id: number): Promise<AdminUserDetail> {
    const { data } = await api.get<AdminUserDetail>(`/admin/users/${id}`)
    return data
}

export async function blockUser(id: number): Promise<AdminUser> {
    const { data } = await api.post<AdminUser>(`/admin/users/${id}/block`)
    return data
}

export async function unblockUser(id: number): Promise<AdminUser> {
    const { data } = await api.post<AdminUser>(`/admin/users/${id}/unblock`)
    return data
}

export async function deleteUser(id: number): Promise<void> {
    await api.delete(`/admin/users/${id}`)
}

export interface TripsQuery {
    isPublic?: boolean
    userId?: number
    page?: number
    size?: number
}

export async function getTrips(query: TripsQuery): Promise<Page<AdminTrip>> {
    const { data } = await api.get<Page<AdminTrip>>('/admin/trips', {
        params: {
            isPublic: query.isPublic,
            userId: query.userId,
            page: query.page ?? 0,
            size: query.size ?? 20,
        },
    })
    return data
}

export async function getTrip(id: number): Promise<AdminTripDetail> {
    const { data } = await api.get<AdminTripDetail>(`/admin/trips/${id}`)
    return data
}

export async function deleteTrip(id: number): Promise<void> {
    await api.delete(`/admin/trips/${id}`)
}
