import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { dbError, serverError } from '@/lib/api/responses'

const DAY_MS = 1000 * 60 * 60 * 24

function average(values: number[]): number | null {
  if (values.length === 0) return null
  return Math.round((values.reduce((sum, v) => sum + v, 0) / values.length) * 10) / 10
}

function standardDeviation(values: number[]): number | null {
  if (values.length < 2) return null
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length
  return Math.round(Math.sqrt(variance) * 10) / 10
}

export async function GET() {
  try {
    const db = getSupabaseAdmin()

    const [cyclesResult, logsResult] = await Promise.all([
      db.from('cycles').select('start_date, period_length').order('start_date', { ascending: true }),
      db.from('daily_logs').select('log_date'),
    ])

    if (cyclesResult.error) return dbError(cyclesResult.error)
    if (logsResult.error) return dbError(logsResult.error)

    const cycles = cyclesResult.data ?? []
    const cycleLengths: number[] = []
    for (let i = 1; i < cycles.length; i++) {
      const previous = new Date(cycles[i - 1].start_date).getTime()
      const current = new Date(cycles[i].start_date).getTime()
      cycleLengths.push(Math.round((current - previous) / DAY_MS))
    }

    const periodLengths = cycles
      .map((c) => c.period_length)
      .filter((v): v is number => typeof v === 'number')

    return NextResponse.json({
      statistics: {
        cycle_count: cycles.length,
        average_cycle_length: average(cycleLengths),
        cycle_length_variability: standardDeviation(cycleLengths),
        average_period_length: average(periodLengths),
        cycle_lengths: cycleLengths,
        days_logged: (logsResult.data ?? []).length,
      },
    })
  } catch {
    return serverError()
  }
}
