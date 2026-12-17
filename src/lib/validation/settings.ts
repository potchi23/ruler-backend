import { z } from 'zod'

export const settingsUpdateSchema = z
  .object({
    display_name: z.string().trim().max(60),
    average_cycle_length: z.number().int().min(15).max(60),
    average_period_length: z.number().int().min(1).max(14),
    notifications_enabled: z.boolean(),
    anonymous_mode: z.boolean(),
    pill_reminder: z.boolean(),
    water_reminder: z.boolean(),
    pregnancy_mode: z.boolean(),
  })
  .partial()
  .strict()

export type SettingsUpdate = z.infer<typeof settingsUpdateSchema>
