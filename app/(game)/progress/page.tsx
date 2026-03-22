'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { get } from '@/app/lib/api'
import { authStorage } from '@/app/lib/auth'
import type { LevelProgress } from '@/app/types/game'

interface ProgressResponse {
  levels:           LevelProgress[]
  total_score:      number
  levels_completed: number
}

function formatTime(seconds: number): string {
  if (seconds < 60)   return `${seconds}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`
}

export default function ProgressPage() {
  const router = useRouter()
  const [data,    setData]    = useState<ProgressResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const authId = authStorage.getAuthId()
    if (!authId) { router.replace('/login'); return }

    get<ProgressResponse>('/api/game/progress')
      .then(setData)
      .finally(() => setLoading(false))
  }, [router])

  if (loading) return <LoadingScreen />

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="border-b border-gray-800 px-6 py-4 flex items-center gap-4">
        <button onClick={() => router.push('/home')} className="text-gray-400 hover:text-white transition text-sm">
          ← Trang chủ
        </button>
        <h1 className="font-bold text-lg">Tiến trình của tôi</h1>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-8">

        {data && (
          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="bg-gray-900 rounded-xl p-5">
              <p className="text-xs text-gray-500 mb-1">Tổng điểm</p>
              <p className="text-2xl font-bold text-indigo-400">{data.total_score}</p>
            </div>
            <div className="bg-gray-900 rounded-xl p-5">
              <p className="text-xs text-gray-500 mb-1">Màn đã hoàn thành</p>
              <p className="text-2xl font-bold text-teal-400">
                {data.levels_completed} / {data.levels.length}
              </p>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {data?.levels.map((level) => {
            const pct = level.challenges_total > 0
              ? Math.round((level.challenges_done / level.challenges_total) * 100)
              : 0

            return (
              <div key={level.level_id} className="bg-gray-900 rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-medium">{level.level_name}</h2>
                  {level.is_completed ? (
                    <span className="text-xs bg-teal-800 text-teal-300 px-2 py-0.5 rounded-full">Hoàn thành</span>
                  ) : (
                    <span className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded-full">Đang làm</span>
                  )}
                </div>

                <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden mb-3">
                  <div
                    className="h-full bg-indigo-500 rounded-full transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center gap-4 text-xs text-gray-500">
                  <span>{level.challenges_done}/{level.challenges_total} thử thách</span>
                  <span>{level.score} điểm</span>
                  {level.time_spent > 0 && <span>{formatTime(level.time_spent)}</span>}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )
}