import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase/client'
import { z } from 'zod'

const cycleSchema = z.object({
  start_date: z.string().date(),
  end_date: z.string().date().optional(),
  cycle_length: z.number().int().positive().optional(),
  period_length: z.number().int().positive().optional(),
  notes: z.string().optional(),
})

export async function GET(request: Request) {
  const { data: { session} } = await supabase.auth.getSession()

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data, error } = await supabase
    .from('cycles')
    .select('*')
    .eq('user_id', session.user.id)
    .order('start_date', { ascending: false })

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
    const validation = cycleSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json({ error: validation.error.format() }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('cycles')
      .insert({
        user_id: session.user.id,
        start_date: validation.data.start_date,
        end_date: validation.data.end_date,
        cycle_length: validation.data.cycle_length,
        period_length: validation.data.period_length,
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