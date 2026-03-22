export interface RegisterRequest {
  username: string
  realname: string
  password: string
  email: string
}

export interface RegisterResponse {
  success: boolean
  auth_id: number
}

export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  sessionId: string
}

export interface VerifyOtpRequest {
  sessionId: string
  otp: string
}

export interface VerifyOtpResponse {
  access_token: string
  refresh_token: string
  auth_id: number
  role: string
}

export interface RefreshRequest {
  refreshToken: string
}

export interface RefreshResponse {
  access_token: string
  refresh_token: string
}