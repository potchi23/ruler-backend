import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { dailyLogSchema } from '@/lib/validation/daily-log'
import { badRequest, dbError, serverError } from '@/lib/api/responses'

export async function GET() {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('daily_logs')
      .select('*')
      .order('log_date', { ascending: false })

    if (error) return dbError(error)
    return NextResponse.json({ data })
  } catch {
    return serverError()
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = dailyLogSchema.safeParse(body)
  if (!parsed.success) return badRequest(parsed.error.flatten())

  try {
    const { data, error } = await getSupabaseAdmin()
      .from('daily_logs')
      .insert(parsed.data)
      .select()
      .single()

    if (error) return dbError(error)
    return NextResponse.json({ data }, { status: 201 })
  } catch {
    return serverError()
  }
}
