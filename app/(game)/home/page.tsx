'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { get } from '@/app/lib/api'
import { authStorage } from '@/app/lib/auth'
import type { LevelSummary } from '@/app/types/game'
import type { Profile } from '@/app/types/player'

const LEVEL_ICON: Record<number, string> = {
  1: '🌲',
  2: '🌉',
  3: '🗼',
}

export default function HomePage() {
  const router = useRouter()
  const [levels,  setLevels]  = useState<LevelSummary[]>([])
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const authId = authStorage.getAuthId()
    if (!authId) { router.replace('/login'); return }

    Promise.all([
      get<{ levels: LevelSummary[] }>('/api/game/levels'),
      get<Profile>('/api/user/profile'),
    ])
      .then(([levelRes, profileRes]) => {
        setLevels(levelRes.levels)
        setProfile(profileRes)
      })
      .finally(() => setLoading(false))
  }, [router])

  const handleLogout = () => {
    authStorage.clear()
    document.cookie = 'access_token=; path=/; max-age=0'
    router.replace('/login')
  }

  if (loading) return <LoadingScreen />

  return (
    <div className="min-h-screen bg-gray-950 text-white">

      {/* Navbar */}
      <nav className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <span className="text-lg font-bold text-indigo-400">GameFun</span>
        <div className="flex items-center gap-4">
          {profile && (
            <div className="flex items-center gap-2 text-sm text-gray-300">
              <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold">
                {profile.username[0].toUpperCase()}
              </div>
              <span>{profile.username}</span>
              <span className="text-indigo-400 font-medium">{profile.total_score} pts</span>
            </div>
          )}
          <button
            onClick={() => router.push('/profile')}
            className="text-sm text-gray-400 hover:text-white transition"
          >
            Hồ sơ
          </button>
          <button
            onClick={() => router.push('/leaderboard')}
            className="text-sm text-gray-400 hover:text-white transition"
          >
            Xếp hạng
          </button>
          {authStorage.isAdmin() && (
            <button onClick={() => router.push('/admin')} className="text-sm text-red-400 hover:text-red-300 transition">
                Admin
            </button>
          )}
          <button
            onClick={handleLogout}
            className="text-sm text-red-400 hover:text-red-300 transition"
          >
            Đăng xuất
          </button>
        </div>
      </nav>

      {/* Hero */}
      <div className="px-6 py-10 max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-2">Chọn màn chơi</h1>
        <p className="text-gray-400 text-sm mb-10">
          Hoàn thành từng màn để mở khoá màn tiếp theo
        </p>

        {/* Level cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {levels.map((level) => (
            <LevelCard
              key={level.id}
              level={level}
              onClick={() => {
                if (level.is_unlocked) router.push(`/play/${level.id}`)
              }}
            />
          ))}
        </div>

        {/* Progress summary */}
        {levels.length > 0 && (
          <div className="mt-10 bg-gray-900 rounded-xl p-5 flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Tiến trình tổng thể</p>
              <p className="text-lg font-bold mt-1">
                {levels.filter((l) => l.is_completed).length} / {levels.length} màn hoàn thành
              </p>
            </div>
            <button
              onClick={() => router.push('/progress')}
              className="text-sm text-indigo-400 hover:text-indigo-300 transition"
            >
              Xem chi tiết →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function LevelCard({ level, onClick }: { level: LevelSummary; onClick: () => void }) {
  const locked    = !level.is_unlocked
  const completed = level.is_completed

  return (
    <button
      onClick={onClick}
      disabled={locked}
      className={[
        'relative text-left rounded-2xl p-6 border transition w-full',
        locked
          ? 'bg-gray-900 border-gray-800 opacity-50 cursor-not-allowed'
          : completed
            ? 'bg-teal-950 border-teal-700 hover:border-teal-500 cursor-pointer'
            : 'bg-gray-900 border-gray-700 hover:border-indigo-500 cursor-pointer',
      ].join(' ')}
    >
      {/* icon */}
      <div className="text-4xl mb-4">{LEVEL_ICON[level.id] ?? '🎮'}</div>

      {/* status badge */}
      {completed && (
        <span className="absolute top-4 right-4 text-xs bg-teal-800 text-teal-300
                         px-2 py-0.5 rounded-full font-medium">
          Hoàn thành
        </span>
      )}
      {locked && (
        <span className="absolute top-4 right-4 text-xs bg-gray-800 text-gray-400
                         px-2 py-0.5 rounded-full font-medium">
          Khoá
        </span>
      )}

      <h2 className="font-bold text-base mb-1">{level.name}</h2>
      <p className="text-gray-400 text-sm mb-4 line-clamp-2">{level.description}</p>

      <div className="flex items-center justify-between text-xs text-gray-500">
        <span>{level.challenge_count} thử thách</span>
        {!locked && !completed && <span className="text-indigo-400">Bắt đầu →</span>}
        {completed            && <span className="text-teal-400">Chơi lại →</span>}
      </div>
    </button>
  )
}

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent
                        rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-400 text-sm">Đang tải...</p>
      </div>
    </div>
  )
}