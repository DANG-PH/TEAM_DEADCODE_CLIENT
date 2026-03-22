'use client'

import { useState, useRef, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { post, get } from '@/app/lib/api'
import { authStorage } from '@/app/lib/auth'
import { VerifyOtpResponse } from '@/app/types/auth'

function VerifyOtpForm() {
  const router       = useRouter()
  const searchParams = useSearchParams()
  const sessionId    = searchParams.get('sessionId') ?? ''

  const [otp, setOtp]         = useState(['', '', '', '', '', ''])
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)
  const inputs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    if (!sessionId) router.replace('/login')
    inputs.current[0]?.focus()
  }, [sessionId, router])

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return
    const next = [...otp]
    next[index] = value.slice(-1)
    setOtp(next)
    if (value && index < 5) inputs.current[index + 1]?.focus()
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputs.current[index - 1]?.focus()
    }
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (pasted.length === 6) {
      setOtp(pasted.split(''))
      inputs.current[5]?.focus()
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const otpString = otp.join('')
    if (otpString.length < 6) {
      setError('Vui lòng nhập đủ 6 chữ số.')
      return
    }
    setError('')
    setLoading(true)

    try {
      const res = await post<VerifyOtpResponse>('/api/auth/verify-otp', { sessionId, otp: otpString })

      // lưu token vào localStorage
      authStorage.save(res.access_token, res.refresh_token, res.auth_id, res.role)
      document.cookie = `access_token=${res.access_token}; path=/; max-age=${60 * 60 * 24}`
      document.cookie = `role=${res.role}; path=/; max-age=${60 * 60 * 24}`

      router.replace('/home')
    } catch (err: any) {
      setError(err?.message ?? 'OTP không đúng hoặc đã hết hạn.')
      setOtp(['', '', '', '', '', ''])
      inputs.current[0]?.focus()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950 px-4">
      <div className="w-full max-w-md bg-gray-900 rounded-2xl p-8 shadow-xl text-center">

        <div className="w-14 h-14 bg-indigo-600/20 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-7 h-7 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
          </svg>
        </div>

        <h1 className="text-2xl font-bold text-white mb-1">Xác thực OTP</h1>
        <p className="text-gray-400 text-sm mb-8">
          Nhập mã 6 chữ số đã gửi đến email của bạn
        </p>

        <form onSubmit={handleSubmit}>
          <div className="flex justify-center gap-3 mb-6" onPaste={handlePaste}>
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={(el) => { inputs.current[i] = el }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                className="w-11 h-12 text-center text-xl font-bold text-white bg-gray-800
                           border border-gray-700 rounded-lg focus:outline-none
                           focus:border-indigo-500 transition"
              />
            ))}
          </div>

          {error && (
            <p className="text-red-400 text-sm bg-red-900/30 border border-red-800
                          rounded-lg px-4 py-2 mb-4">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || otp.join('').length < 6}
            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800
                       disabled:cursor-not-allowed text-white font-medium rounded-lg py-2.5
                       transition text-sm"
          >
            {loading ? 'Đang xác thực...' : 'Xác nhận'}
          </button>
        </form>

        <p className="text-gray-500 text-sm mt-4">
          Nhập sai?{' '}
          <button
            onClick={() => router.replace('/login')}
            className="text-indigo-400 hover:text-indigo-300 transition"
          >
            Quay lại đăng nhập
          </button>
        </p>
      </div>
    </div>
  )
}

export default function VerifyOtpPage() {
  return (
    <Suspense>
      <VerifyOtpForm />
    </Suspense>
  )
}