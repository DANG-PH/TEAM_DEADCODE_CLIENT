import axios from 'axios'
import { authStorage } from './auth'

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  timeout: 10000,
})

api.interceptors.request.use((config) => {
  const token = authStorage.getAccessToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res.data,
  async (err) => {
    const original = err.config

    if (err.response?.status === 401 && !original._retry) {
      original._retry = true

      const refreshToken = authStorage.getRefreshToken()
      if (!refreshToken) {
        authStorage.clear()
        window.location.href = '/login'
        return Promise.reject(err)
      }

      try {
        const res = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL}/api/auth/refresh`,
          { refreshToken },
        )
        // truyền đủ 4 tham số — giữ nguyên role cũ khi refresh
        authStorage.save(
          res.data.access_token,
          res.data.refresh_token,
          authStorage.getAuthId()!,
          authStorage.getRole() ?? 'USER',
        )
        // cập nhật cookie access_token
        document.cookie = `access_token=${res.data.access_token}; path=/; max-age=${60 * 60 * 24}`
        original.headers.Authorization = `Bearer ${res.data.access_token}`
        return api(original)
      } catch {
        authStorage.clear()
        document.cookie = 'access_token=; path=/; max-age=0'
        document.cookie = 'role=; path=/; max-age=0'
        window.location.href = '/login'
      }
    }

    return Promise.reject(err.response?.data ?? err)
  },
)

export const get = <T>(url: string): Promise<T> =>
  api.get(url) as unknown as Promise<T>

export const post = <T>(url: string, data?: unknown): Promise<T> =>
  api.post(url, data) as unknown as Promise<T>

export const patch = <T>(url: string, data?: unknown): Promise<T> =>
  api.patch(url, data) as unknown as Promise<T>

export const del = <T>(url: string): Promise<T> =>
  api.delete(url) as unknown as Promise<T>

export default api