'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { get, post, patch, del } from '@/app/lib/api'
import { authStorage } from '@/app/lib/auth'

interface LevelItem {
  id: number; name: string; description: string; story: string
  order: number; is_active: boolean; challenge_count: number
}
interface ChallengeItem {
  id: number; title: string; type: string; description: string
  starter_code: string; max_score: number; order: number; hint_count: number
}
interface HintItem     { id: number; content: string; index: number }
interface TestCaseItem { id: number; input: string; expected_output: string; order: number }

type Tab   = 'levels' | 'challenges' | 'hints' | 'testcases'
type Modal = 'level' | 'challenge' | 'hint' | 'testcase' | null

export default function AdminPage() {
  const router = useRouter()
  const [tab,          setTab]          = useState<Tab>('levels')
  const [levels,       setLevels]       = useState<LevelItem[]>([])
  const [challenges,   setChallenges]   = useState<ChallengeItem[]>([])
  const [hints,        setHints]        = useState<HintItem[]>([])
  const [testCases,    setTestCases]    = useState<TestCaseItem[]>([])
  const [selLevel,     setSelLevel]     = useState<LevelItem | null>(null)
  const [selChallenge, setSelChallenge] = useState<ChallengeItem | null>(null)
  const [loading,      setLoading]      = useState(true)
  const [modal,        setModal]        = useState<Modal>(null)
  const [editTarget,   setEditTarget]   = useState<any>(null)
  const [saving,       setSaving]       = useState(false)
  const [form,         setForm]         = useState<Record<string, any>>({})

  useEffect(() => {
    if (!authStorage.isAdmin()) { router.replace('/home'); return }
    fetchLevels()
  }, [router])

  const fetchLevels     = () => { setLoading(true); get<{ levels: LevelItem[] }>('/api/admin/levels').then((r) => setLevels(r.levels)).finally(() => setLoading(false)) }
  const fetchChallenges = (lid: number) => { setLoading(true); get<{ challenges: ChallengeItem[] }>(`/api/admin/levels/${lid}/challenges`).then((r) => setChallenges(r.challenges)).finally(() => setLoading(false)) }
  const fetchHints      = (cid: number) => { get<{ hints: HintItem[] }>(`/api/admin/challenges/${cid}/hints`).then((r) => setHints(r.hints)) }
  const fetchTestCases  = (cid: number) => { get<{ test_cases: TestCaseItem[] }>(`/api/admin/challenges/${cid}/test-cases`).then((r) => setTestCases(r.test_cases)) }

  const openCreate = (type: Modal) => {
    setEditTarget(null)
    setForm(
      type === 'level'     ? { name: '', description: '', story: '', order: levels.length + 1 } :
      type === 'challenge' ? { title: '', description: '', type: 'variable', starter_code: '', max_score: 100, order: challenges.length + 1 } :
      type === 'hint'      ? { content: '', index: hints.length } :
                             { input: '', expected_output: '', order: testCases.length + 1 }
    )
    setModal(type)
  }

  const openEdit = (type: 'level' | 'challenge', item: any) => {
    setEditTarget(item); setForm({ ...item }); setModal(type)
  }

  const fc = (k: string, v: any) => setForm((p) => ({ ...p, [k]: v }))

  const handleSave = async () => {
    setSaving(true)
    try {
      if (modal === 'level') {
        if (editTarget) {
          await patch(`/api/admin/levels/${editTarget.id}`, form)
        } else {
          const { is_active, ...createForm } = form
          await post('/api/admin/levels', createForm)
        }
        fetchLevels()
      } else if (modal === 'challenge' && selLevel) {
        editTarget
          ? await patch(`/api/admin/challenges/${editTarget.id}`, form)
          : await post('/api/admin/challenges', { ...form, level_id: selLevel.id })
        fetchChallenges(selLevel.id)
      } else if (modal === 'hint' && selChallenge) {
        await post('/api/admin/hints', { ...form, challenge_id: selChallenge.id })
        fetchHints(selChallenge.id)
      } else if (modal === 'testcase' && selChallenge) {
        await post('/api/admin/test-cases', { ...form, challenge_id: selChallenge.id })
        fetchTestCases(selChallenge.id)
      }
      setModal(null)
    } catch {}
    finally { setSaving(false) }
  }

  const handleDeleteLevel = async (id: number) => {
    if (!confirm('Xóa level này? Tất cả challenge, hint và test case bên trong cũng bị xóa.')) return
    await del(`/api/admin/levels/${id}`)
    fetchLevels()
    if (selLevel?.id === id) { setSelLevel(null); setChallenges([]); setTab('levels') }
  }

  const handleDeleteChallenge = async (id: number) => {
    if (!confirm('Xóa challenge này?')) return
    await del(`/api/admin/challenges/${id}`)
    if (selLevel) fetchChallenges(selLevel.id)
    if (selChallenge?.id === id) { setSelChallenge(null); setHints([]); setTestCases([]); setTab('challenges') }
  }

  const handleDeleteHint = async (id: number) => {
    if (!confirm('Xóa hint này?')) return
    await del(`/api/admin/hints/${id}`)
    if (selChallenge) fetchHints(selChallenge.id)
  }

  const handleDeleteTestCase = async (id: number) => {
    if (!confirm('Xóa test case này?')) return
    await del(`/api/admin/test-cases/${id}`)
    if (selChallenge) fetchTestCases(selChallenge.id)
  }

  if (loading && levels.length === 0) return <Spinner />

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">

      {/* Header */}
      <div className="border-b border-gray-800 px-6 py-4 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-indigo-400 font-bold text-lg">GameFun</span>
          <span className="text-xs bg-red-900 text-red-300 px-2 py-0.5 rounded-full font-medium">Admin</span>
        </div>
        <button onClick={() => router.push('/home')} className="text-sm text-gray-400 hover:text-white transition">
          ← Về trang game
        </button>
      </div>

      <div className="flex flex-1 overflow-hidden">

        {/* Sidebar */}
        <div className="w-60 border-r border-gray-800 p-4 space-y-1 flex-shrink-0">
          <p className="text-xs text-gray-600 uppercase tracking-wide mb-3">Nội dung</p>
          <NavItem active={tab === 'levels'} label="Levels" count={levels.length} onClick={() => setTab('levels')} />
          {selLevel && (
            <NavItem active={tab === 'challenges'} label={`↳ ${selLevel.name}`} count={challenges.length}
              onClick={() => setTab('challenges')} indent />
          )}
          {selChallenge && <>
            <NavItem active={tab === 'hints'} label="↳ Hints" count={hints.length}
              onClick={() => setTab('hints')} indent />
            <NavItem active={tab === 'testcases'} label="↳ Test Cases" count={testCases.length}
              onClick={() => setTab('testcases')} indent />
          </>}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">

          {/* LEVELS */}
          {tab === 'levels' && (
            <Pane title="Levels" btnLabel="+ Level" onAdd={() => openCreate('level')}>
              {levels.length === 0 && <Empty text="Chưa có level nào" />}
              {levels.map((l) => (
                <Row key={l.id}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs text-gray-600">#{l.order}</span>
                      <span className="font-medium text-sm truncate">{l.name}</span>
                      {!l.is_active && <Badge label="Ẩn" color="gray" />}
                    </div>
                    <p className="text-xs text-gray-500 line-clamp-1">{l.description}</p>
                    <p className="text-xs text-gray-700 mt-0.5">{l.challenge_count} challenges</p>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <Btn label="Challenges" c="indigo" onClick={() => {
                      setSelLevel(l); setSelChallenge(null); setHints([]); setTestCases([])
                      fetchChallenges(l.id); setTab('challenges')
                    }} />
                    <Btn label="Sửa" c="amber" onClick={() => openEdit('level', l)} />
                    <Btn label="Xóa" c="red" onClick={() => handleDeleteLevel(l.id)} />
                  </div>
                </Row>
              ))}
            </Pane>
          )}

          {/* CHALLENGES */}
          {tab === 'challenges' && selLevel && (
            <Pane title={`Challenges — ${selLevel.name}`} btnLabel="+ Challenge" onAdd={() => openCreate('challenge')}>
              {challenges.length === 0 && <Empty text="Chưa có challenge nào" />}
              {challenges.map((c) => (
                <Row key={c.id}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs text-gray-600">#{c.order}</span>
                      <span className="font-medium text-sm truncate">{c.title}</span>
                      <TypeBadge type={c.type} />
                    </div>
                    <p className="text-xs text-gray-500 line-clamp-1">{c.description}</p>
                    <p className="text-xs text-gray-700 mt-0.5">Max: {c.max_score} pts · {c.hint_count} hints</p>
                    {c.starter_code && (
                      <pre className="mt-2 bg-gray-950 text-green-400 text-xs font-mono px-3 py-2 rounded-lg overflow-x-auto max-h-20">
                        {c.starter_code}
                      </pre>
                    )}
                  </div>
                  <div className="flex gap-2 flex-shrink-0 items-start">
                    <Btn label="Hints" c="indigo" onClick={() => {
                      setSelChallenge(c); fetchHints(c.id); fetchTestCases(c.id); setTab('hints')
                    }} />
                    <Btn label="Sửa" c="amber" onClick={() => openEdit('challenge', c)} />
                    <Btn label="Xóa" c="red" onClick={() => handleDeleteChallenge(c.id)} />
                  </div>
                </Row>
              ))}
            </Pane>
          )}

          {/* HINTS */}
          {tab === 'hints' && selChallenge && (
            <Pane title={`Hints — ${selChallenge.title}`} btnLabel="+ Hint" onAdd={() => openCreate('hint')}>
              {hints.length === 0 && <Empty text="Chưa có hint nào" />}
              {hints.map((h) => (
                <Row key={h.id}>
                  <div className="flex-1">
                    <span className="text-xs text-gray-600 block mb-1">Hint #{h.index}</span>
                    <p className="text-sm text-gray-200">{h.content}</p>
                  </div>
                  <Btn label="Xóa" c="red" onClick={() => handleDeleteHint(h.id)} />
                </Row>
              ))}
            </Pane>
          )}

          {/* TEST CASES */}
          {tab === 'testcases' && selChallenge && (
            <Pane title={`Test Cases — ${selChallenge.title}`} btnLabel="+ Test Case" onAdd={() => openCreate('testcase')}>
              {testCases.length === 0 && <Empty text="Chưa có test case nào" />}
              {testCases.map((t) => (
                <Row key={t.id}>
                  <div className="flex-1 grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-xs text-gray-500 block mb-1">Input (stdin)</span>
                      <pre className="text-sm text-gray-200 font-mono bg-gray-950 px-3 py-2 rounded-lg whitespace-pre-wrap">
                        {t.input || '(trống)'}
                      </pre>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500 block mb-1">Expected output</span>
                      <pre className="text-sm text-green-400 font-mono bg-gray-950 px-3 py-2 rounded-lg whitespace-pre-wrap">
                        {t.expected_output}
                      </pre>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 flex-shrink-0">
                    <span className="text-xs text-gray-600 text-center">#{t.order}</span>
                    <Btn label="Xóa" c="red" onClick={() => handleDeleteTestCase(t.id)} />
                  </div>
                </Row>
              ))}
            </Pane>
          )}
        </div>
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setModal(null) }}>
          <div className="bg-gray-900 rounded-2xl p-6 w-full max-w-lg border border-gray-700 max-h-[90vh] overflow-y-auto">
            <h2 className="font-bold text-base mb-5">
              {editTarget ? 'Chỉnh sửa' : 'Tạo mới'}{' '}
              {modal === 'level' ? 'Level' : modal === 'challenge' ? 'Challenge' : modal === 'hint' ? 'Hint' : 'Test Case'}
            </h2>

            <div className="space-y-4">
              {modal === 'level' && <>
                <F label="Tên level"  value={form.name}        onChange={(v) => fc('name', v)} />
                <F label="Mô tả"      value={form.description} onChange={(v) => fc('description', v)} ta />
                <F label="Câu chuyện" value={form.story}       onChange={(v) => fc('story', v)} ta />
                <F label="Thứ tự"     value={String(form.order)} onChange={(v) => fc('order', Number(v))} type="number" />
                {editTarget && (
                  <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
                    <input type="checkbox" checked={form.is_active ?? true}
                      onChange={(e) => fc('is_active', e.target.checked)} className="accent-indigo-500" />
                    Hiển thị (active)
                  </label>
                )}
              </>}

              {modal === 'challenge' && <>
                <F label="Tiêu đề" value={form.title}       onChange={(v) => fc('title', v)} />
                <F label="Đề bài"  value={form.description} onChange={(v) => fc('description', v)} ta />
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Loại</label>
                  <select value={form.type} onChange={(e) => fc('type', e.target.value)}
                    className="w-full bg-gray-800 text-white text-sm rounded-lg px-3 py-2 border border-gray-700 focus:outline-none focus:border-indigo-500">
                    <option value="variable">variable</option>
                    <option value="condition">condition</option>
                    <option value="loop">loop</option>
                  </select>
                </div>
                <F label="Starter code" value={form.starter_code} onChange={(v) => fc('starter_code', v)} ta mono />
                <div className="grid grid-cols-2 gap-3">
                  <F label="Max score" value={String(form.max_score)} onChange={(v) => fc('max_score', Number(v))} type="number" />
                  <F label="Thứ tự"    value={String(form.order)}     onChange={(v) => fc('order', Number(v))}     type="number" />
                </div>
              </>}

              {modal === 'hint' && <>
                <F label="Nội dung gợi ý"   value={form.content} onChange={(v) => fc('content', v)} ta />
                <F label="Thứ tự (0-based)" value={String(form.index)} onChange={(v) => fc('index', Number(v))} type="number" />
              </>}

              {modal === 'testcase' && <>
                <F label="Input (stdin) — để trống nếu không có" value={form.input} onChange={(v) => fc('input', v)} ta />
                <F label="Expected output"  value={form.expected_output} onChange={(v) => fc('expected_output', v)} ta mono />
                <F label="Thứ tự"           value={String(form.order)}   onChange={(v) => fc('order', Number(v))} type="number" />
              </>}
            </div>

            <div className="flex gap-3 mt-6 justify-end">
              <button onClick={() => setModal(null)} className="px-4 py-2 text-sm text-gray-400 hover:text-white transition">Huỷ</button>
              <button onClick={handleSave} disabled={saving}
                className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm px-5 py-2 rounded-lg transition font-medium">
                {saving ? 'Đang lưu...' : 'Lưu'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function NavItem({ active, label, count, onClick, indent }: { active: boolean; label: string; count: number; onClick: () => void; indent?: boolean }) {
  return (
    <button onClick={onClick} className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center justify-between transition ${active ? 'bg-indigo-900 text-indigo-200' : 'text-gray-400 hover:text-white hover:bg-gray-800'} ${indent ? 'pl-6' : ''}`}>
      <span className="truncate">{label}</span>
      <span className="text-xs bg-gray-700 text-gray-500 px-1.5 py-0.5 rounded-full ml-2 flex-shrink-0">{count}</span>
    </button>
  )
}

function Pane({ title, btnLabel, onAdd, children }: { title: string; btnLabel: string; onAdd: () => void; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h2 className="font-bold text-lg">{title}</h2>
        <button onClick={onAdd} className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm px-4 py-2 rounded-lg transition font-medium">{btnLabel}</button>
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  )
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex items-start gap-4 hover:border-gray-700 transition">{children}</div>
}

function Empty({ text }: { text: string }) {
  return <p className="text-gray-600 text-sm text-center py-6">{text}</p>
}

function Badge({ label, color }: { label: string; color: string }) {
  const c: Record<string, string> = { gray: 'bg-gray-800 text-gray-400' }
  return <span className={`text-xs px-2 py-0.5 rounded-full ${c[color]}`}>{label}</span>
}

function TypeBadge({ type }: { type: string }) {
  const c: Record<string, string> = { variable: 'bg-blue-900 text-blue-300', condition: 'bg-amber-900 text-amber-300', loop: 'bg-purple-900 text-purple-300' }
  return <span className={`text-xs px-2 py-0.5 rounded-full ${c[type] ?? 'bg-gray-800 text-gray-400'}`}>{type}</span>
}

function Btn({ label, c, onClick }: { label: string; c: string; onClick: () => void }) {
  const colors: Record<string, string> = { indigo: 'bg-indigo-900 text-indigo-300 hover:bg-indigo-800', amber: 'bg-amber-900 text-amber-300 hover:bg-amber-800', red: 'bg-red-900 text-red-300 hover:bg-red-800' }
  return <button onClick={onClick} className={`text-xs px-3 py-1.5 rounded-lg transition font-medium whitespace-nowrap ${colors[c]}`}>{label}</button>
}

function F({ label, value, onChange, ta, mono, type }: { label: string; value: string; onChange: (v: string) => void; ta?: boolean; mono?: boolean; type?: string }) {
  const base = `w-full bg-gray-800 text-white text-sm rounded-lg px-3 py-2 border border-gray-700 focus:outline-none focus:border-indigo-500 transition ${mono ? 'font-mono text-green-400' : ''}`
  return (
    <div>
      <label className="block text-xs text-gray-500 mb-1">{label}</label>
      {ta ? <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3} className={base + ' resize-y'} /> : <input type={type ?? 'text'} value={value} onChange={(e) => onChange(e.target.value)} className={base} />}
    </div>
  )
}

function Spinner() {
  return <div className="min-h-screen bg-gray-950 flex items-center justify-center"><div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>
}