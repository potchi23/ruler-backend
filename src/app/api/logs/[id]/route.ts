import { NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { dailyLogSchema } from '@/lib/validation/daily-log'
import { badRequest, dbError, notFound, serverError } from '@/lib/api/responses'

type Context = { params: Promise<{ id: string }> }

async function symptomIdsFor(db: SupabaseClient, logId: string): Promise<string[] | null> {
  const { data, error } = await db.from('daily_symptoms').select('symptom_id').eq('daily_log_id', logId)
  if (error) return null
  return (data ?? []).map((row: { symptom_id: string }) => row.symptom_id)
}

export async function GET(_request: Request, context: Context) {
  const { id } = await context.params
  try {
    const db = getSupabaseAdmin()
    const { data: log, error } = await db.from('daily_logs').select('*').eq('id', id).maybeSingle()
    if (error) return dbError(error)
    if (!log) return notFound()

    const symptomIds = await symptomIdsFor(db, id)
    if (symptomIds === null) return serverError()
    return NextResponse.json({ data: { ...log, symptom_ids: symptomIds } })
  } catch {
    return serverError()
  }
}

export async function PATCH(request: Request, context: Context) {
  const { id } = await context.params
  const body = await request.json().catch(() => null)
  const parsed = dailyLogSchema.partial().safeParse(body)
  if (!parsed.success) return badRequest(parsed.error.flatten())
  if (Object.keys(parsed.data).length === 0) return badRequest({ form: ['Nothing to update'] })

  try {
    const db = getSupabaseAdmin()
    const { symptom_ids, ...fields } = parsed.data

    const { data: log, error } = await db.from('daily_logs').update(fields).eq('id', id).select().maybeSingle()
    if (error) return dbError(error)
    if (!log) return notFound()

    if (symptom_ids !== undefined) {
      const { error: clearError } = await db.from('daily_symptoms').delete().eq('daily_log_id', id)
      if (clearError) return dbError(clearError)

      const uniqueIds = [...new Set(symptom_ids)]
      if (uniqueIds.length > 0) {
        const { error: linkError } = await db
          .from('daily_symptoms')
          .insert(uniqueIds.map((symptomId) => ({ daily_log_id: id, symptom_id: symptomId })))
        if (linkError) {
          if (linkError.code === '23503') {
            return NextResponse.json({ error: 'One of the selected symptoms no longer exists' }, { status: 400 })
          }
          return dbError(linkError)
        }
      }
    }

    const currentSymptomIds = await symptomIdsFor(db, id)
    if (currentSymptomIds === null) return serverError()
    return NextResponse.json({ data: { ...log, symptom_ids: currentSymptomIds } })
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
