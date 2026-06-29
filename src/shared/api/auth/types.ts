import type { ApiResponse } from '../types.js'

export type AuthUser = {
  id: string
  email: string
  name: string
}

export type AuthSession = {
  user: AuthUser
}

export type LoginCredentials = {
  email: string
  password: string
}

export type RegisterCredentials = {
  email: string
  password: string
  name: string
}

export type AuthResponse = ApiResponse<AuthSession>
