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
