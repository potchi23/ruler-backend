import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { dailyLogSchema } from '@/lib/validation/daily-log'
import { badRequest, dbError, serverError } from '@/lib/api/responses'
import { isValidISODate } from '@/lib/cycle-calculations'
import type { SupabaseClient } from '@supabase/supabase-js'

async function symptomIdsFor(db: SupabaseClient, logId: string): Promise<string[] | null> {
  const { data, error } = await db.from('daily_symptoms').select('symptom_id').eq('daily_log_id', logId)
  if (error) return null
  return (data ?? []).map((row: { symptom_id: string }) => row.symptom_id)
}

export async function GET(request: Request) {
  const date = new URL(request.url).searchParams.get('date')

  try {
    const db = getSupabaseAdmin()

    if (date) {
      if (!isValidISODate(date)) return badRequest({ date: ['Use YYYY-MM-DD'] })

      const { data: log, error } = await db
        .from('daily_logs')
        .select('*')
        .eq('log_date', date)
        .maybeSingle()

      if (error) return dbError(error)
      if (!log) return NextResponse.json({ data: null })

      const symptomIds = await symptomIdsFor(db, log.id)
      if (symptomIds === null) return serverError()
      return NextResponse.json({ data: { ...log, symptom_ids: symptomIds } })
    }

    const { data, error } = await db
      .from('daily_logs')
      .select('*')
      .order('log_date', { ascending: false })

    if (error) return dbError(error)
    return NextResponse.json({ data })
  } catch {
    return serverError()
  }
}

/**
 * Saves a daily log for its log_date. If a log already exists for that date it
 * is updated, and its selected symptoms are replaced with `symptom_ids`.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = dailyLogSchema.safeParse(body)
  if (!parsed.success) return badRequest(parsed.error.flatten())

  try {
    const db = getSupabaseAdmin()
    const { symptom_ids, ...fields } = parsed.data

    const { data: log, error } = await db
      .from('daily_logs')
      .upsert(fields, { onConflict: 'log_date' })
      .select()
      .single()

    if (error) return dbError(error)

    const { error: clearError } = await db.from('daily_symptoms').delete().eq('daily_log_id', log.id)
    if (clearError) return dbError(clearError)

    const uniqueIds = [...new Set(symptom_ids ?? [])]
    if (uniqueIds.length > 0) {
      const { error: linkError } = await db
        .from('daily_symptoms')
        .insert(uniqueIds.map((symptomId) => ({ daily_log_id: log.id, symptom_id: symptomId })))

      if (linkError) {
        if (linkError.code === '23503') {
          return NextResponse.json({ error: 'One of the selected symptoms no longer exists' }, { status: 400 })
        }
        return dbError(linkError)
      }
    }

    return NextResponse.json({ data: { ...log, symptom_ids: uniqueIds } }, { status: 201 })
  } catch {
    return serverError()
  }
}
