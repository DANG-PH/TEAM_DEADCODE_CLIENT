export interface Profile {
  auth_id: number
  username: string
  realname: string
  avatar: string
  total_score: number
  rank: number
}

export interface ScoreEntry {
  level_id: number
  level_name: string
  score: number
  time_spent: number
  completed_at: string
}

export interface LeaderboardEntry {
  rank: number
  auth_id: number
  username: string
  avatar: string
  total_score: number
}