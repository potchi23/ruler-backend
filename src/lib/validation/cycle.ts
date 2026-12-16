import { z } from 'zod'

export const cycleSchema = z.object({
  start_date: z.string().date(),
  end_date: z.string().date().nullable().optional(),
  cycle_length: z.number().int().positive().nullable().optional(),
  period_length: z.number().int().positive().nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
})

export const cycleUpdateSchema = cycleSchema.partial()
