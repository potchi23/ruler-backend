import { NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { dbError, serverError } from '@/lib/api/responses'
import { diffDays, periodLengthOf, isValidISODate } from '@/lib/cycle-calculations'
import type { CycleLength, SymptomPattern } from '@/types'

const MAX_CHART_CYCLES = 6

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function average(values: number[]): number | null {
  if (values.length === 0) return null
  return round1(values.reduce((sum, v) => sum + v, 0) / values.length)
}

function variability(values: number[]): number | null {
  if (values.length < 2) return null
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length
  return round1(Math.sqrt(variance))
}

interface CycleRow {
  start_date: string
  end_date: string | null
  period_length: number | null
}

async function symptomPatterns(
  db: SupabaseClient,
  cycles: CycleRow[],
  logs: { id: string; log_date: string }[]
): Promise<SymptomPattern[] | null> {
  const [linksResult, symptomsResult] = await Promise.all([
    db.from('daily_symptoms').select('symptom_id, daily_log_id'),
    db.from('symptoms').select('id, name'),
  ])
  if (linksResult.error) return null
  if (symptomsResult.error) return null

  const logDateById = new Map(logs.map((log) => [log.id, log.log_date]))
  const nameById = new Map(
    (symptomsResult.data ?? []).map((row: { id: string; name: string }) => [row.id, row.name])
  )
  const starts = cycles.map((c) => c.start_date).filter(isValidISODate).sort()

  const groups = new Map<string, { count: number; days: number[] }>()
  for (const row of linksResult.data ?? []) {
    const { symptom_id: symptomId, daily_log_id: logId } = row as { symptom_id: string; daily_log_id: string }
    const logDate = logDateById.get(logId)
    if (!logDate) continue
    const group = groups.get(symptomId) ?? { count: 0, days: [] }
    group.count += 1
    const cycleStart = [...starts].reverse().find((start) => start <= logDate)
    if (cycleStart) group.days.push(diffDays(logDate, cycleStart) + 1)
    groups.set(symptomId, group)
  }

  return [...groups.entries()]
    .map(([symptomId, group]) => ({
      symptom_id: symptomId,
      name: nameById.get(symptomId) ?? 'Symptom',
      count: group.count,
      average_cycle_day: group.days.length > 0 ? round1(average(group.days) ?? 0) : null,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
}

export async function GET() {
  try {
    const db = getSupabaseAdmin()

    const [cyclesResult, logsResult] = await Promise.all([
      db
        .from('cycles')
        .select('start_date, end_date, period_length')
        .order('start_date', { ascending: true }),
      db.from('daily_logs').select('id, log_date'),
    ])

    if (cyclesResult.error) return dbError(cyclesResult.error)
    if (logsResult.error) return dbError(logsResult.error)

    const cycles = (cyclesResult.data ?? []) as CycleRow[]
    const logs = (logsResult.data ?? []) as { id: string; log_date: string }[]

    const allLengths: CycleLength[] = []
    const intervalDays: number[] = []
    for (let i = 1; i < cycles.length; i++) {
      const length = diffDays(cycles[i].start_date, cycles[i - 1].start_date)
      if (length < 15 || length > 90) continue
      intervalDays.push(length)
      allLengths.push({
        start_date: cycles[i - 1].start_date,
        length,
        period_length: periodLengthOf({ ...cycles[i - 1], start_date: cycles[i - 1].start_date }),
      })
    }

    const periodLengths = cycles
      .map((c) => periodLengthOf({ start_date: c.start_date, end_date: c.end_date, period_length: c.period_length }))
      .filter((v): v is number => v !== null)

    const patterns = await symptomPatterns(db, cycles, logs)
    if (patterns === null) return serverError()

    return NextResponse.json({
      statistics: {
        cycle_count: cycles.length,
        average_cycle_length: average(intervalDays),
        cycle_length_variability: variability(intervalDays),
        average_period_length: average(periodLengths),
        cycle_lengths: allLengths.slice(-MAX_CHART_CYCLES),
        days_logged: logs.length,
        symptom_patterns: patterns,
      },
    })
  } catch {
    return serverError()
  }
}
