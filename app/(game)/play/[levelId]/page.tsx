'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { get, post } from '@/app/lib/api'
import { authStorage } from '@/app/lib/auth'
import type { LevelDetail, ChallengeItem } from '@/app/types/game'

export default function PlayPage() {
  const router  = useRouter()
  const params  = useParams()
  const levelId = Number(params.levelId)

  const [level,   setLevel]   = useState<LevelDetail | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const authId = authStorage.getAuthId()
    if (!authId) { router.replace('/login'); return }

    get<LevelDetail>(`/api/game/levels/${levelId}`)
      .then((res) => {
        setLevel(res)
        return post('/api/game/levels/' + levelId + '/start', {})
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [levelId, router])

  if (loading) return <LoadingScreen />
  if (!level)  return <NotFound onBack={() => router.push('/home')} />

  const done  = level.challenges.filter((c) => c.is_completed).length
  const total = level.challenges.length
  const pct   = total > 0 ? Math.round((done / total) * 100) : 0

  return (
    <div className="min-h-screen bg-gray-950 text-white">

      <div className="border-b border-gray-800 px-6 py-4 flex items-center gap-4">
        <button onClick={() => router.push('/home')} className="text-gray-400 hover:text-white transition text-sm">
          ← Quay lại
        </button>
        <h1 className="font-bold text-lg flex-1">{level.name}</h1>
        <span className="text-sm text-gray-400">{done}/{total} hoàn thành</span>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-8">

        {level.story && (
          <div className="bg-indigo-950 border border-indigo-800 rounded-xl p-5 mb-8">
            <p className="text-xs text-indigo-400 font-medium mb-1 uppercase tracking-wide">Câu chuyện</p>
            <p className="text-gray-200 text-sm leading-relaxed">{level.story}</p>
          </div>
        )}

        <div className="mb-8">
          <div className="flex justify-between text-xs text-gray-500 mb-2">
            <span>Tiến trình màn</span>
            <span>{pct}%</span>
          </div>
          <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-500 rounded-full transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="space-y-3">
          {level.challenges.map((challenge, index) => (
            <ChallengeRow
              key={challenge.id}
              challenge={challenge}
              index={index}
              onClick={() => router.push(`/challenge/${challenge.id}`)}
            />
          ))}
        </div>

        {done === total && total > 0 && (
          <div className="mt-8 text-center">
            <p className="text-teal-400 font-medium mb-3">Bạn đã hoàn thành tất cả thử thách!</p>
            <button
              onClick={() => router.push('/home')}
              className="bg-teal-600 hover:bg-teal-500 text-white px-8 py-2.5 rounded-lg font-medium transition text-sm"
            >
              Về trang chủ
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function ChallengeRow({ challenge, index, onClick }: { challenge: ChallengeItem; index: number; onClick: () => void }) {
  const TYPE_COLOR: Record<string, string> = {
    variable:  'bg-blue-900  text-blue-300  border-blue-800',
    condition: 'bg-amber-900 text-amber-300 border-amber-800',
    loop:      'bg-purple-900 text-purple-300 border-purple-800',
  }

  return (
    <button
      onClick={onClick}
      className="w-full text-left bg-gray-900 border border-gray-800 hover:border-indigo-600 rounded-xl px-5 py-4 flex items-center gap-4 transition"
    >
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${challenge.is_completed ? 'bg-teal-600 text-white' : 'bg-gray-800 text-gray-400'}`}>
        {challenge.is_completed ? '✓' : index + 1}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm truncate">{challenge.title}</p>
      </div>
      <span className={`text-xs px-2 py-0.5 rounded-full border flex-shrink-0 ${TYPE_COLOR[challenge.type] ?? 'bg-gray-800 text-gray-400 border-gray-700'}`}>
        {challenge.type}
      </span>
      <span className="text-gray-600 text-sm flex-shrink-0">→</span>
    </button>
  )
}

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )
}

function NotFound({ onBack }: { onBack: () => void }) {
  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center text-white">
      <div className="text-center">
        <p className="text-gray-400 mb-4">Không tìm thấy màn chơi</p>
        <button onClick={onBack} className="text-indigo-400 hover:text-indigo-300 transition text-sm">← Quay lại</button>
      </div>
    </div>
  )
}