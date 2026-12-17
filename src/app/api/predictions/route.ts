import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import {
  calculateCycle,
  isValidISODate,
  todayISO,
  type CycleData,
} from '@/lib/cycle-calculations'
import { badRequest, dbError, serverError } from '@/lib/api/responses'

export async function GET(request: Request) {
  const dateParam = new URL(request.url).searchParams.get('date')
  if (dateParam && !isValidISODate(dateParam)) {
    return badRequest({ date: ['Use YYYY-MM-DD'] })
  }
  // The client passes its local date so estimates don't shift across time zones.
  const referenceDate = dateParam ?? todayISO()

  try {
    const db = getSupabaseAdmin()

    const [cyclesResult, settingsResult] = await Promise.all([
      db.from('cycles').select('*').order('start_date', { ascending: false }).limit(12),
      db.from('user_settings').select('*').eq('id', 1).maybeSingle(),
    ])

    if (cyclesResult.error) return dbError(cyclesResult.error)

    // The engine expects oldest-first history.
    const cycles = ((cyclesResult.data ?? []) as CycleData[]).slice().reverse()
    const settings = settingsResult.data

    const prediction = calculateCycle(cycles, referenceDate, {
      defaultCycleLength: settings?.average_cycle_length,
      defaultPeriodLength: settings?.average_period_length,
    })

    return NextResponse.json({
      prediction,
      disclaimer:
        'Estimates based on your logged history. Not medical advice and not a method of contraception.',
    })
  } catch {
    return serverError()
  }
}
