export type Role = 'USER' | 'ADMIN'

export interface TokenResponse {
    accessToken: string
    refreshToken: string
    tokenType: string
    expiresIn: number
}

export interface AdminMe {
    username: string
    role: Role
}

export interface AdminUser {
    id: number
    email: string
    username: string
    role: Role
    blocked: boolean
    isPublic: boolean
    createdAt: string
}

export interface AdminStats {
    users: number
    trips: number
    points: number
    countries: number
    recentUsers: AdminUser[]
}

export interface Page<T> {
    content: T[]
    page: {
        size: number
        number: number
        totalElements: number
        totalPages: number
    }
}

export interface AdminUserDetail {
    id: number
    email: string
    username: string
    role: Role
    blocked: boolean
    isPublic: boolean
    createdAt: string
    tripCount: number
}
