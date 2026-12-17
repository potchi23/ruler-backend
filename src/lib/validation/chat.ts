import { z } from 'zod'

export const CHAT_CATEGORIES = ['cycle', 'pregnancy', 'wellness'] as const

export const chatCategorySchema = z.enum(CHAT_CATEGORIES)

export const chatPostSchema = z.object({
  alias: z.string().trim().min(1).max(40),
  category: chatCategorySchema,
  body: z.string().trim().min(1).max(1000),
})

export const chatCommentSchema = z.object({
  alias: z.string().trim().min(1).max(40),
  body: z.string().trim().min(1).max(1000),
})
