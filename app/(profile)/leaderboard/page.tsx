'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { get } from '@/app/lib/api'
import { authStorage } from '@/app/lib/auth'
import type { LeaderboardEntry } from '@/app/types/player'

interface LeaderboardResponse {
  entries: LeaderboardEntry[]
  total:   number
}

const RANK_COLOR: Record<number, string> = {
  1: 'text-yellow-400',
  2: 'text-gray-300',
  3: 'text-amber-600',
}

export default function LeaderboardPage() {
  const router  = useRouter()
  const [data,    setData]    = useState<LeaderboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const myAuthId = authStorage.getAuthId()

  useEffect(() => {
    if (!myAuthId) { router.replace('/login'); return }

    get<LeaderboardResponse>('/api/user/leaderboard?limit=20&offset=0')
      .then(setData)
      .finally(() => setLoading(false))
  }, [router, myAuthId])

  if (loading) return <LoadingScreen />

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="border-b border-gray-800 px-6 py-4 flex items-center gap-4">
        <button onClick={() => router.push('/home')} className="text-gray-400 hover:text-white transition text-sm">
          ← Trang chủ
        </button>
        <h1 className="font-bold text-lg">Bảng xếp hạng</h1>
        <span className="text-xs text-gray-500 ml-auto">{data?.total ?? 0} người chơi</span>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-8">

        {/* Top 3 podium */}
        {data && data.entries.length >= 3 && (
          <div className="flex items-end justify-center gap-4 mb-10">
            {[data.entries[1], data.entries[0], data.entries[2]].map((entry, pos) => {
              const heights = ['h-20', 'h-28', 'h-16']
              const labels  = ['2nd', '1st', '3rd']
              const colors  = ['bg-gray-700', 'bg-yellow-600', 'bg-amber-700']
              return (
                <div key={entry.auth_id} className="flex flex-col items-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-indigo-700 flex items-center justify-center text-sm font-bold">
                    {entry.username[0].toUpperCase()}
                  </div>
                  <p className="text-xs text-gray-300 truncate max-w-[70px] text-center">{entry.username}</p>
                  <p className="text-xs font-bold text-indigo-400">{entry.total_score}</p>
                  <div className={`w-20 ${heights[pos]} ${colors[pos]} rounded-t-lg flex items-center justify-center`}>
                    <span className="text-white font-bold text-sm">{labels[pos]}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Full list */}
        <div className="space-y-2">
          {data?.entries.map((entry) => {
            const isMe = entry.auth_id === myAuthId
            return (
              <div
                key={entry.auth_id}
                className={`flex items-center gap-4 px-5 py-3 rounded-xl border transition ${
                  isMe
                    ? 'bg-indigo-950 border-indigo-700'
                    : 'bg-gray-900 border-gray-800'
                }`}
              >
                {/* Rank */}
                <span className={`w-6 text-center font-bold text-sm flex-shrink-0 ${RANK_COLOR[entry.rank] ?? 'text-gray-500'}`}>
                  {entry.rank}
                </span>

                {/* Avatar */}
                <div className="w-8 h-8 rounded-full bg-indigo-700 flex items-center justify-center text-xs font-bold flex-shrink-0">
                  {entry.username[0].toUpperCase()}
                </div>

                {/* Name */}
                <span className="flex-1 text-sm font-medium truncate">
                  {entry.username}
                  {isMe && <span className="text-xs text-indigo-400 ml-2">(bạn)</span>}
                </span>

                {/* Score */}
                <span className="text-indigo-400 font-bold text-sm">{entry.total_score} pts</span>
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