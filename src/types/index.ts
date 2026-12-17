export type FlowIntensity = 'light' | 'medium' | 'heavy' | 'very_heavy'
export type MoodTag = 'happy' | 'sad' | 'energetic' | 'irritable' | 'calm' | 'anxious'
export type DischargeType = 'none' | 'creamy' | 'watery' | 'egg_white'
export type ChatCategory = 'cycle' | 'pregnancy' | 'wellness'

export interface Cycle {
  id: string
  start_date: string
  end_date: string | null
  cycle_length: number | null
  period_length: number | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface DailyLog {
  id: string
  log_date: string
  flow_intensity: FlowIntensity | null
  pain_level: number | null
  moods: MoodTag[]
  discharge: DischargeType | null
  protected_sex: boolean
  ovulation_test_positive: boolean
  water_glasses: number | null
  sleep_hours: number | null
  workout: boolean
  notes: string | null
  symptom_ids?: string[]
}

export interface Symptom {
  id: string
  name: string
  category: string | null
  description: string | null
}

export interface UserSettings {
  id: number
  display_name: string
  average_cycle_length: number
  average_period_length: number
  notifications_enabled: boolean
  anonymous_mode: boolean
  pill_reminder: boolean
  water_reminder: boolean
  pregnancy_mode: boolean
}

export interface ChatPost {
  id: string
  alias: string
  category: ChatCategory
  body: string
  likes: number
  created_at: string
  comment_count: number
}

export interface ChatComment {
  id: string
  post_id: string
  alias: string
  body: string
  created_at: string
}

export interface SymptomPattern {
  symptom_id: string
  name: string
  count: number
  average_cycle_day: number | null
}

export interface CycleLength {
  start_date: string
  length: number
  period_length: number | null
}

export interface Statistics {
  cycle_count: number
  average_cycle_length: number | null
  cycle_length_variability: number | null
  average_period_length: number | null
  cycle_lengths: CycleLength[]
  days_logged: number
  symptom_patterns: SymptomPattern[]
}
