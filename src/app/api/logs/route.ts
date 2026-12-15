import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase/client'
import { z } from 'zod'

const dailyLogSchema = z.object({
  log_date: z.string().date(),
  flow_intensity: z.enum(['light', 'medium', 'heavy', 'very_heavy']).optional(),
  pain_level: z.number().int().min(0).max(10).optional(),
  mood: z.enum(['low', 'medium', 'high']).optional(),
  energy_level: z.number().int().min(1).max(5).optional(),
  notes: z.string().optional(),
})

export async function GET(request: Request) {
  const { data: { session} } = await supabase.auth.getSession()

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data, error } = await supabase
    .from('daily_logs')
    .select('*')
    .eq('user_id', session.user.id)
    .order('log_date', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data })
}

export async function POST(request: Request) {
  const { data: { session} } = await supabase.auth.getSession()

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const validation = dailyLogSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json({ error: validation.error.format() }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('daily_logs')
      .insert({
        user_id: session.user.id,
        log_date: validation.data.log_date,
        flow_intensity: validation.data.flow_intensity,
        pain_level: validation.data.pain_level,
        mood: validation.data.mood,
        energy_level: validation.data.energy_level,
        notes: validation.data.notes,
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