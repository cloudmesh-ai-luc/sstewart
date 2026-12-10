
import { apiRequest } from './api'

export interface LoginResponse {
  access_token: string
  token_type: string
}

export interface Operator {
  id: number
  email: string
  role: string
  is_active: boolean
}

export function login(
  email: string,
  password: string,
): Promise<LoginResponse> {
  return apiRequest<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function getCurrentOperator(
  token: string,
): Promise<Operator> {
  return apiRequest<Operator>('/api/auth/me', {}, token)
}
