import { z } from 'zod'

export const dailyLogSchema = z.object({
  log_date: z.string().date(),
  flow_intensity: z.enum(['light', 'medium', 'heavy', 'very_heavy']).optional(),
  pain_level: z.number().int().min(0).max(10).optional(),
  mood: z.enum(['low', 'medium', 'high']).optional(),
  energy_level: z.number().int().min(1).max(5).optional(),
  notes: z.string().optional(),
})

export type DailyLogFormData = z.infer<typeof dailyLogSchema>