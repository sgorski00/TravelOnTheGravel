import { api } from './client'
import type { AdminStats, AdminUser, AdminUserDetail, Page } from '../types'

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
