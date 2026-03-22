const ACCESS_TOKEN_KEY  = 'access_token'
const REFRESH_TOKEN_KEY = 'refresh_token'
const AUTH_ID_KEY       = 'auth_id'
const ROLE_KEY          = 'role'

export const authStorage = {
  save(accessToken: string, refreshToken: string, authId: number, role: string) {
    localStorage.setItem(ACCESS_TOKEN_KEY,  accessToken)
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
    localStorage.setItem(AUTH_ID_KEY,       String(authId))
    localStorage.setItem(ROLE_KEY,          role)
  },

  getAccessToken(): string | null {
    return localStorage.getItem(ACCESS_TOKEN_KEY)
  },

  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY)
  },

  getAuthId(): number | null {
    const v = localStorage.getItem(AUTH_ID_KEY)
    return v ? Number(v) : null
  },

  getRole(): string | null {
    return localStorage.getItem(ROLE_KEY)
  },

  isAdmin(): boolean {
    return localStorage.getItem(ROLE_KEY) === 'ADMIN'
  },

  isLoggedIn(): boolean {
    return !!localStorage.getItem(ACCESS_TOKEN_KEY)
  },

  clear() {
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
    localStorage.removeItem(AUTH_ID_KEY)
    localStorage.removeItem(ROLE_KEY)
  },
}