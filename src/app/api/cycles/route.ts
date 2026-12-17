import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { cycleSchema } from '@/lib/validation/cycle'
import { badRequest, dbError, serverError } from '@/lib/api/responses'
import { diffDays, todayISO } from '@/lib/cycle-calculations'

export async function GET() {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('cycles')
      .select('*')
      .order('start_date', { ascending: false })

    if (error) return dbError(error)
    return NextResponse.json({ data })
  } catch {
    return serverError()
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = cycleSchema.safeParse(body)
  if (!parsed.success) return badRequest(parsed.error.flatten())

  const { start_date, end_date } = parsed.data
  if (start_date > todayISO()) {
    return badRequest({ start_date: ['Start date cannot be in the future'] })
  }
  if (end_date && end_date < start_date) {
    return badRequest({ end_date: ['End date must be on or after the start date'] })
  }

  const payload = { ...parsed.data }
  if (payload.end_date && (payload.period_length === undefined || payload.period_length === null)) {
    payload.period_length = diffDays(payload.end_date, start_date) + 1
  }

  try {
    const { data, error } = await getSupabaseAdmin()
      .from('cycles')
      .insert(payload)
      .select()
      .single()

    if (error) return dbError(error)
    return NextResponse.json({ data }, { status: 201 })
  } catch {
    return serverError()
  }
}
