export interface LevelSummary {
  id: number
  name: string
  description: string
  is_unlocked: boolean
  is_completed: boolean
  challenge_count: number
}

export interface ChallengeItem {
  id: number
  title: string
  type: 'variable' | 'condition' | 'loop'
  is_completed: boolean
}

export interface LevelDetail {
  id: number
  name: string
  description: string
  story: string
  is_unlocked: boolean
  challenges: ChallengeItem[]
}

export interface Challenge {
  id: number
  level_id: number
  title: string
  description: string
  type: 'variable' | 'condition' | 'loop'
  starter_code: string
  max_score: number
  hint_count: number
}

export interface TestResult {
  input: string
  expected: string
  actual: string
  passed: boolean
}

export interface SubmitAnswerResponse {
  passed: boolean
  score: number
  feedback: string
  line_count: number
  execution_ms: number
  test_results: TestResult[]
}

export interface LevelProgress {
  level_id: number
  level_name: string
  is_completed: boolean
  challenges_done: number
  challenges_total: number
  score: number
  time_spent: number
}

export interface RunCodeResponse {
  stdout: string
  stderr: string
  exit_code: number
  execution_ms: number
  timed_out: boolean
}

export interface ValidateCodeResponse {
  passed:       boolean
  feedback:     string
  score:        number
  line_count:   number
  test_results: TestResult[]
}