'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { get, post } from '@/app/lib/api'
import { authStorage } from '@/app/lib/auth'
import type { Challenge, SubmitAnswerResponse, RunCodeResponse, ValidateCodeResponse } from '@/app/types/game'

type Language = 'python' | 'javascript'

export default function ChallengePage() {
  const router      = useRouter()
  const params      = useParams()
  const challengeId = Number(params.id)

  const [challenge,    setChallenge]    = useState<Challenge | null>(null)
  const [code,         setCode]         = useState('')
  const [language,     setLanguage]     = useState<Language>('python')
  const [result,       setResult]       = useState<SubmitAnswerResponse | null>(null)
  const [checkResult,  setCheckResult]  = useState<ValidateCodeResponse | null>(null)
  const [runOutput,    setRunOutput]    = useState<RunCodeResponse | null>(null)
  const [hint,         setHint]         = useState<string | null>(null)
  const [hintIndex,    setHintIndex]    = useState(0)
  const [hintDone,     setHintDone]     = useState(false)
  const [submitting,   setSubmitting]   = useState(false)
  const [checking,     setChecking]     = useState(false)
  const [running,      setRunning]      = useState(false)
  const [loading,      setLoading]      = useState(true)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const authId = authStorage.getAuthId()
    if (!authId) { router.replace('/login'); return }

    get<Challenge>(`/api/game/challenges/${challengeId}`)
      .then((res) => {
        setChallenge(res)
        setCode(res.starter_code || '')
      })
      .finally(() => setLoading(false))
  }, [challengeId, router])

  const handleRun = async () => {
    setRunning(true)
    setRunOutput(null)
    try {
      const res = await post<RunCodeResponse>('/api/game/code/run', {
        code, language, stdin: '',
      })
      setRunOutput(res)
    } catch (err: any) {
      setRunOutput({ stdout: '', stderr: err?.message ?? 'Lỗi khi chạy code', exit_code: 1, execution_ms: 0, timed_out: false })
    } finally {
      setRunning(false)
    }
  }

  const handleValidate = async () => {
    setChecking(true)
    setCheckResult(null)
    try {
      const res = await post<ValidateCodeResponse>('/api/game/code/validate', {
        challenge_id: challengeId,
        code,
        language,
      })
      setCheckResult(res)
    } catch (err: any) {
      setCheckResult({
        passed: false,
        feedback: err?.message ?? 'Lỗi kiểm tra',
        score: 0,
        line_count: 0,
        test_results: [],
      })
    } finally {
      setChecking(false)
    }
  }

  const handleSubmit = async () => {
    const authId = authStorage.getAuthId()
    if (!authId || !challenge) return
    setSubmitting(true)
    setResult(null)
    try {
      const res = await post<SubmitAnswerResponse>(`/api/game/challenges/${challengeId}/submit`, {
        auth_id: authId, challenge_id: challengeId, code, language,
      })
      setResult(res)
    } catch (err: any) {
      setResult({
        passed: false, score: 0,
        feedback: err?.message ?? 'Nộp bài thất bại.',
        line_count: 0, execution_ms: 0, test_results: [],
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleHint = async () => {
    if (hintDone) return
    try {
      const res = await get<{ hint: string; is_last: boolean }>(
        `/api/game/challenges/${challengeId}/hint?index=${hintIndex}`,
      )
      setHint(res.hint)
      setHintIndex((i) => i + 1)
      if (res.is_last) setHintDone(true)
    } catch {}
  }

  const handleTab = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Tab') return
    e.preventDefault()
    const el    = e.currentTarget
    const start = el.selectionStart
    const end   = el.selectionEnd
    const next  = code.substring(0, start) + '    ' + code.substring(end)
    setCode(next)
    setTimeout(() => { el.selectionStart = el.selectionEnd = start + 4 }, 0)
  }

  if (loading)    return <LoadingScreen />
  if (!challenge) return <NotFound onBack={() => router.back()} />

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">

      {/* Header */}
      <div className="border-b border-gray-800 px-6 py-3 flex items-center gap-4 flex-shrink-0">
        <button onClick={() => router.back()} className="text-gray-400 hover:text-white transition text-sm">
          ← Quay lại
        </button>
        <div className="flex-1">
          <h1 className="font-bold text-sm">{challenge.title}</h1>
          <span className={`text-xs px-2 py-0.5 rounded-full ${TYPE_COLOR[challenge.type]}`}>
            {challenge.type}
          </span>
        </div>
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value as Language)}
          className="bg-gray-800 text-white text-sm rounded-lg px-3 py-1.5 border border-gray-700 focus:outline-none focus:border-indigo-500"
        >
          <option value="python">Python</option>
          <option value="javascript">JavaScript</option>
        </select>
      </div>

      {/* Main layout */}
      <div className="flex flex-1 overflow-hidden">

        {/* Left panel */}
        <div className="w-80 flex-shrink-0 border-r border-gray-800 overflow-y-auto p-5 space-y-5">

          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Đề bài</p>
            <p className="text-sm text-gray-200 leading-relaxed whitespace-pre-wrap">
              {challenge.description}
            </p>
          </div>

          {/* Hint */}
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">
              Gợi ý ({hintIndex}/{challenge.hint_count})
            </p>
            {hint && (
              <div className="bg-amber-950 border border-amber-800 rounded-lg p-3 text-sm text-amber-200 mb-2">
                {hint}
              </div>
            )}
            {!hintDone && hintIndex < challenge.hint_count && (
              <button onClick={handleHint} className="text-xs text-amber-400 hover:text-amber-300 transition">
                {hintIndex === 0 ? 'Xem gợi ý' : 'Gợi ý tiếp theo'} →
              </button>
            )}
            {hintDone && <p className="text-xs text-gray-600">Đã hết gợi ý</p>}
          </div>

          {/* Check result — thử nghiệm, không lưu điểm */}
          {checkResult && (
            <div className={`rounded-lg p-4 border text-sm ${
              checkResult.passed ? 'bg-blue-950 border-blue-700' : 'bg-red-950 border-red-800'
            }`}>
              <div className="flex items-center justify-between mb-1">
                <p className={`font-bold ${checkResult.passed ? 'text-blue-300' : 'text-red-300'}`}>
                  {checkResult.passed ? '✓ Test pass' : '✗ Chưa pass'}
                </p>
                <span className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded-full">
                  Thử nghiệm
                </span>
              </div>
              <p className="text-gray-300">{checkResult.feedback}</p>
              <p className="text-xs text-gray-500 mt-1">{checkResult.line_count} dòng</p>
              {checkResult.test_results.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  {checkResult.test_results.map((t, i) => (
                    <div key={i} className={`text-xs rounded px-2 py-1 ${
                      t.passed ? 'bg-blue-900/50 text-blue-300' : 'bg-red-900/50 text-red-300'
                    }`}>
                      {t.passed ? '✓' : '✗'} Test {i + 1}
                      {!t.passed && (
                        <span className="text-gray-400"> — expected: {t.expected}, got: {t.actual}</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Submit result — chính thức */}
          {result && (
            <div className={`rounded-lg p-4 border text-sm ${
              result.passed ? 'bg-teal-950 border-teal-700' : 'bg-red-950 border-red-800'
            }`}>
              <p className={`font-bold mb-1 ${result.passed ? 'text-teal-300' : 'text-red-300'}`}>
                {result.passed ? '✓ Chính xác!' : '✗ Chưa đúng'}
              </p>
              <p className="text-gray-300">{result.feedback}</p>
              {result.passed && (
                <p className="text-xs text-gray-500 mt-2">
                  Điểm: {result.score} · {result.line_count} dòng · {result.execution_ms}ms
                </p>
              )}
              {result.test_results.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  {result.test_results.map((t, i) => (
                    <div key={i} className={`text-xs rounded px-2 py-1 ${
                      t.passed ? 'bg-teal-900/50 text-teal-300' : 'bg-red-900/50 text-red-300'
                    }`}>
                      {t.passed ? '✓' : '✗'} Test {i + 1}
                      {!t.passed && (
                        <span className="text-gray-400"> — expected: {t.expected}, got: {t.actual}</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {result.passed && (
                <button
                  onClick={() => router.back()}
                  className="mt-3 w-full bg-teal-600 hover:bg-teal-500 text-white text-xs py-1.5 rounded-lg transition font-medium"
                >
                  Về danh sách thử thách
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right panel — editor + output */}
        <div className="flex-1 flex flex-col overflow-hidden">

          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={handleTab}
              spellCheck={false}
              className="w-full h-full bg-gray-900 text-green-300 font-mono text-sm p-5 resize-none focus:outline-none leading-relaxed"
              placeholder={`# Viết code ${language} của bạn ở đây...`}
            />
          </div>

          {runOutput && (
            <div className="border-t border-gray-800 bg-gray-900 px-5 py-3 max-h-40 overflow-y-auto">
              <p className="text-xs text-gray-500 mb-1">Output</p>
              {runOutput.stdout && (
                <pre className="text-sm text-gray-200 font-mono whitespace-pre-wrap">{runOutput.stdout}</pre>
              )}
              {runOutput.stderr && (
                <pre className="text-sm text-red-400 font-mono whitespace-pre-wrap">{runOutput.stderr}</pre>
              )}
              {runOutput.timed_out && (
                <p className="text-yellow-400 text-xs">Timeout — code chạy quá lâu</p>
              )}
              <p className="text-xs text-gray-600 mt-1">{runOutput.execution_ms}ms</p>
            </div>
          )}

          {/* Action bar */}
          <div className="border-t border-gray-800 px-5 py-3 flex items-center gap-3 flex-shrink-0">
            <button
              onClick={handleRun}
              disabled={running}
              className="bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-white text-sm px-4 py-2 rounded-lg transition font-medium"
            >
              {running ? 'Đang chạy...' : '▶ Chạy thử'}
            </button>

            <button
              onClick={handleValidate}
              disabled={checking}
              className="bg-blue-700 hover:bg-blue-600 disabled:opacity-50 text-white text-sm px-4 py-2 rounded-lg transition font-medium"
            >
              {checking ? 'Đang kiểm tra...' : '✓ Kiểm tra'}
            </button>

            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm px-5 py-2 rounded-lg transition font-medium ml-auto"
            >
              {submitting ? 'Đang nộp...' : 'Nộp bài'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

const TYPE_COLOR: Record<string, string> = {
  variable:  'bg-blue-900  text-blue-300',
  condition: 'bg-amber-900 text-amber-300',
  loop:      'bg-purple-900 text-purple-300',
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
        <p className="text-gray-400 mb-4">Không tìm thấy thử thách</p>
        <button onClick={onBack} className="text-indigo-400 hover:text-indigo-300 text-sm transition">
          ← Quay lại
        </button>
      </div>
    </div>
  )
}