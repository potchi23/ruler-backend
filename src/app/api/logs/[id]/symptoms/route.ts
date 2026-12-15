import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase/client'
import { z } from 'zod'

const dailySymptomSchema = z.object({
  symptom_id: z.string().uuid(),
  severity: z.number().int().min(1).max(10).default(1),
})

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { data: { session} } = await supabase.auth.getSession()

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const validation = dailySymptomSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json({ error: validation.error.format() }, { status: 400 })
    }

    // First check if the daily log exists and belongs to the user
    const dailyLogId = (await context.params).id
    const { data: log, error: logError } = await supabase
      .from('daily_logs')
      .select('*')
      .eq('id', dailyLogId)
      .eq('user_id', session.user.id)
      .single()

    if (logError) {
      return NextResponse.json({ error: 'Daily log not found' }, { status: 404 })
    }

    const { data, error } = await supabase
      .from('daily_symptoms')
      .insert({
        user_id: session.user.id,
        daily_log_id: dailyLogId,
        symptom_id: validation.data.symptom_id,
        severity: validation.data.severity,
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data }, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}