import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { cycleUpdateSchema } from '@/lib/validation/cycle'
import { badRequest, dbError, notFound, serverError } from '@/lib/api/responses'
import { diffDays, todayISO } from '@/lib/cycle-calculations'

type Context = { params: Promise<{ id: string }> }

export async function GET(_request: Request, context: Context) {
  const { id } = await context.params
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('cycles')
      .select('*')
      .eq('id', id)
      .maybeSingle()

    if (error) return dbError(error)
    if (!data) return notFound()
    return NextResponse.json({ data })
  } catch {
    return serverError()
  }
}

export async function PATCH(request: Request, context: Context) {
  const { id } = await context.params
  const body = await request.json().catch(() => null)
  const parsed = cycleUpdateSchema.safeParse(body)
  if (!parsed.success) return badRequest(parsed.error.flatten())
  if (Object.keys(parsed.data).length === 0) return badRequest({ form: ['Nothing to update'] })

  try {
    const db = getSupabaseAdmin()
    const { data: existing, error: fetchError } = await db
      .from('cycles')
      .select('*')
      .eq('id', id)
      .maybeSingle()

    if (fetchError) return dbError(fetchError)
    if (!existing) return notFound()

    if (parsed.data.start_date && parsed.data.start_date > todayISO()) {
      return badRequest({ start_date: ['Start date cannot be in the future'] })
    }

    const start = parsed.data.start_date ?? existing.start_date
    const end = parsed.data.end_date !== undefined ? parsed.data.end_date : existing.end_date
    if (end && end < start) {
      return badRequest({ end_date: ['End date must be on or after the start date'] })
    }

    const update = { ...parsed.data }
    if (parsed.data.end_date !== undefined && parsed.data.period_length === undefined) {
      update.period_length = parsed.data.end_date ? diffDays(parsed.data.end_date, start) + 1 : null
    }

    const { data, error } = await db.from('cycles').update(update).eq('id', id).select().single()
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
      .from('cycles')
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
