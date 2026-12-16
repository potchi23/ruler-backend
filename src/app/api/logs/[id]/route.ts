import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { dailyLogSchema } from '@/lib/validation/daily-log'
import { badRequest, dbError, notFound, serverError } from '@/lib/api/responses'

type Context = { params: Promise<{ id: string }> }

export async function GET(_request: Request, context: Context) {
  const { id } = await context.params
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('daily_logs')
      .select('*')
      .eq('id', id)
      .single()

    if (error) return dbError(error)
    return NextResponse.json({ data })
  } catch {
    return serverError()
  }
}

export async function PATCH(request: Request, context: Context) {
  const { id } = await context.params
  const body = await request.json().catch(() => null)
  const parsed = dailyLogSchema.partial().safeParse(body)
  if (!parsed.success) return badRequest(parsed.error.flatten())

  try {
    const { data, error } = await getSupabaseAdmin()
      .from('daily_logs')
      .update(parsed.data)
      .eq('id', id)
      .select()
      .single()

    if (error) return dbError(error)
    return NextResponse.json({ data })
  } catch {
    return serverError()
  }
}

export async function DELETE(_request: Request, context: Context) {
  const { id } = await context.params
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('daily_logs')
      .delete()
      .eq('id', id)
      .select('id')

    if (error) return dbError(error)
    if (!data || data.length === 0) return notFound()
    return NextResponse.json({ success: true })
  } catch {
    return serverError()
  }
}
