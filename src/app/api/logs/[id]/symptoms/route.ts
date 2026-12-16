import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { badRequest, dbError, serverError } from '@/lib/api/responses'

const dailySymptomSchema = z.object({
  symptom_id: z.uuid(),
  severity: z.number().int().min(1).max(10).default(1),
})

type Context = { params: Promise<{ id: string }> }

export async function POST(request: Request, context: Context) {
  const { id } = await context.params
  const body = await request.json().catch(() => null)
  const parsed = dailySymptomSchema.safeParse(body)
  if (!parsed.success) return badRequest(parsed.error.flatten())

  try {
    const { data, error } = await getSupabaseAdmin()
      .from('daily_symptoms')
      .insert({
        daily_log_id: id,
        symptom_id: parsed.data.symptom_id,
        severity: parsed.data.severity,
      })
      .select()
      .single()

    if (error) return dbError(error)
    return NextResponse.json({ data }, { status: 201 })
  } catch {
    return serverError()
  }
}
