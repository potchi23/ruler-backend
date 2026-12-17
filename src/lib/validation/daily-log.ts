import { z } from 'zod'

export const MOOD_TAGS = ['happy', 'sad', 'energetic', 'irritable', 'calm', 'anxious'] as const
export const DISCHARGE_TYPES = ['none', 'creamy', 'watery', 'egg_white'] as const
export const FLOW_INTENSITIES = ['light', 'medium', 'heavy', 'very_heavy'] as const

export const dailyLogSchema = z.object({
  log_date: z.string().date(),
  flow_intensity: z.enum(FLOW_INTENSITIES).nullable().optional(),
  pain_level: z.number().int().min(0).max(10).nullable().optional(),
  moods: z.array(z.enum(MOOD_TAGS)).max(MOOD_TAGS.length).optional(),
  discharge: z.enum(DISCHARGE_TYPES).nullable().optional(),
  protected_sex: z.boolean().optional(),
  ovulation_test_positive: z.boolean().optional(),
  water_glasses: z.number().int().min(0).max(20).nullable().optional(),
  sleep_hours: z.number().min(0).max(24).nullable().optional(),
  workout: z.boolean().optional(),
  notes: z.string().max(2000).nullable().optional(),
  /** Symptom ids selected in the UI; replaced as a set for the log. */
  symptom_ids: z.array(z.uuid()).max(30).optional(),
})

export type DailyLogFormData = z.infer<typeof dailyLogSchema>
