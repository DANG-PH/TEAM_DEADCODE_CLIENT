'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { post } from '@/app/lib/api'
import type { RegisterRequest } from '@/app/types/auth'

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState<RegisterRequest>({
    username: '',
    realname: '',
    email: '',
    password: '',
  })
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await post('/api/auth/register', form)
      // sau register tự động login để lấy sessionId
      const res = await post<{ sessionId: string }>('/api/auth/login', {
        username: form.username,
        password: form.password,
      })
      router.push(`/verify-otp?sessionId=${res.sessionId}`)
    } catch (err: any) {
      setError(err?.message ?? 'Đăng ký thất bại, vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950 px-4">
      <div className="w-full max-w-md bg-gray-900 rounded-2xl p-8 shadow-xl">

        <h1 className="text-2xl font-bold text-white mb-1">Tạo tài khoản</h1>
        <p className="text-gray-400 text-sm mb-8">Bắt đầu hành trình lập trình của bạn</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-300 mb-1">Tên đăng nhập</label>
            <input
              name="username"
              value={form.username}
              onChange={handleChange}
              required
              className="w-full bg-gray-800 text-white rounded-lg px-4 py-2.5 text-sm
                         border border-gray-700 focus:outline-none focus:border-indigo-500 transition"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-1">Họ tên</label>
            <input
              name="realname"
              value={form.realname}
              onChange={handleChange}
              required
              className="w-full bg-gray-800 text-white rounded-lg px-4 py-2.5 text-sm
                         border border-gray-700 focus:outline-none focus:border-indigo-500 transition"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-1">Email</label>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              required
              className="w-full bg-gray-800 text-white rounded-lg px-4 py-2.5 text-sm
                         border border-gray-700 focus:outline-none focus:border-indigo-500 transition"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-1">Mật khẩu</label>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Tối thiểu 6 ký tự"
              required
              minLength={6}
              className="w-full bg-gray-800 text-white rounded-lg px-4 py-2.5 text-sm
                         border border-gray-700 focus:outline-none focus:border-indigo-500 transition"
            />
          </div>

          {error && (
            <p className="text-red-400 text-sm bg-red-900/30 border border-red-800 rounded-lg px-4 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800
                       disabled:cursor-not-allowed text-white font-medium rounded-lg py-2.5
                       transition text-sm"
          >
            {loading ? 'Đang đăng ký...' : 'Đăng ký'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          Đã có tài khoản?{' '}
          <Link href="/login" className="text-indigo-400 hover:text-indigo-300 transition">
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  )
}