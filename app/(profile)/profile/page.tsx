'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { get, patch } from '@/app/lib/api'
import { authStorage } from '@/app/lib/auth'
import type { Profile, ScoreEntry } from '@/app/types/player'

export default function ProfilePage() {
  const router = useRouter()

  const [profile,  setProfile]  = useState<Profile | null>(null)
  const [scores,   setScores]   = useState<ScoreEntry[]>([])
  const [editing,  setEditing]  = useState(false)
  const [realname, setRealname] = useState('')
  const [saving,   setSaving]   = useState(false)
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    const authId = authStorage.getAuthId()
    if (!authId) { router.replace('/login'); return }

    Promise.all([
      get<Profile>('/api/user/profile'),
      get<{ scores: ScoreEntry[] }>('/api/user/scores'),
    ])
      .then(([p, s]) => {
        setProfile(p)
        setRealname(p.realname)
        setScores(s.scores)
      })
      .finally(() => setLoading(false))
  }, [router])

  const handleSave = async () => {
    setSaving(true)
    try {
      await patch('/api/user/profile', { realname })
      setProfile((p) => p ? { ...p, realname } : p)
      setEditing(false)
    } catch {}
    finally { setSaving(false) }
  }

  if (loading) return <LoadingScreen />

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="border-b border-gray-800 px-6 py-4 flex items-center gap-4">
        <button onClick={() => router.push('/home')} className="text-gray-400 hover:text-white transition text-sm">
          ← Trang chủ
        </button>
        <h1 className="font-bold text-lg">Hồ sơ</h1>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-8 space-y-6">

        {/* Avatar + info */}
        <div className="bg-gray-900 rounded-xl p-6 flex items-center gap-5">
          <div className="w-16 h-16 rounded-full bg-indigo-600 flex items-center justify-center text-2xl font-bold flex-shrink-0">
            {profile?.username?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1">
            <p className="font-bold text-lg">{profile?.username}</p>
            {editing ? (
              <div className="flex items-center gap-2 mt-1">
                <input
                  value={realname}
                  onChange={(e) => setRealname(e.target.value)}
                  className="bg-gray-800 text-white text-sm rounded-lg px-3 py-1.5 border border-gray-700
                             focus:outline-none focus:border-indigo-500 flex-1"
                />
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-3 py-1.5 rounded-lg transition"
                >
                  {saving ? '...' : 'Lưu'}
                </button>
                <button
                  onClick={() => { setEditing(false); setRealname(profile?.realname ?? '') }}
                  className="text-gray-400 hover:text-white text-xs px-3 py-1.5 transition"
                >
                  Huỷ
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 mt-1">
                <p className="text-gray-400 text-sm">{profile?.realname}</p>
                <button onClick={() => setEditing(true)} className="text-indigo-400 hover:text-indigo-300 text-xs transition">
                  Sửa
                </button>
              </div>
            )}
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-indigo-400">{profile?.total_score}</p>
            <p className="text-xs text-gray-500">điểm</p>
            <p className="text-sm text-gray-400 mt-1">Hạng #{profile?.rank}</p>
          </div>
        </div>

        {/* Score history */}
        <div>
          <h2 className="font-medium mb-3 text-gray-300">Lịch sử điểm</h2>
          {scores.length === 0 ? (
            <p className="text-gray-600 text-sm">Chưa có điểm nào</p>
          ) : (
            <div className="space-y-2">
              {scores.map((s, i) => (
                <div key={i} className="bg-gray-900 rounded-xl px-5 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{s.level_name}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(s.completed_at).toLocaleDateString('vi-VN')}
                      {' · '}
                      {Math.floor(s.time_spent / 60)}m {s.time_spent % 60}s
                    </p>
                  </div>
                  <span className="text-indigo-400 font-bold">{s.score} pts</span>
                </div>
              ))}
            </div>
          )}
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