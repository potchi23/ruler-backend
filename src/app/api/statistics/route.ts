import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase/client'
import { z } from 'zod'

const statisticsSchema = z.object({
  user_id: z.string(),
})

export async function GET(request: Request) {
  const { data: { session} } = await supabase.auth.getSession()

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    // Fetch cycles for statistics
    const { data: cycles, error: cyclesError } = await supabase
      .from('cycles')
      .select('*')
      .eq('user_id', session.user.id)
      .order('start_date', { ascending: false })

    if (cyclesError) {
      return NextResponse.json({ error: cyclesError.message }, { status: 500 })
    }

    // Fetch daily logs for statistics
    const { data: logs, error: logsError } = await supabase
      .from('daily_logs')
      .select('*')
      .eq('user_id', session.user.id)
      .order('log_date', { ascending: false })

    if (logsError) {
      return NextResponse.json({ error: logsError.message }, { status: 500 })
    }

    // Calculate statistics
    let averageCycleLength = 28
    let averagePeriodLength = 5
    let totalDaysTracked = 0
    let totalDaysPeriod = 0
    let cycleCount = 0

    if (cycles && cycles.length >= 2) {
      // Calculate average cycle length from historical data
      const cycleLengths: number[] = []
      for (let i = 1; i < cycles.length; i++) {
        const prevEnd = new Date(cycles[i - 1].end_date).getTime()
        const currStart = new Date(cycles[i].start_date).getTime()
        const cycleDuration = Math.round((currStart - prevEnd) / (1000 * 60 * 60 * 24))
        cycleLengths.push(cycleDuration)
        cycleCount++
      }
      
      if (cycleLengths.length > 0) {
        const sum = cycleLengths.reduce((a, b) => a + b, 0)
        averageCycleLength = Math.round(sum / cycleLengths.length)
      }
    }

    if (cycles && cycles.length > 0) {
      // Average period length from recorded cycles
      const periodLengths: number[] = cycles
        .filter((c: any) => c.period_length)
        .map((c: any) => c.period_length!)
      
      if (periodLengths.length > 0) {
        const sum = periodLengths.reduce((a, b) => a + b, 0)
        averagePeriodLength = Math.round(sum / periodLengths.length)
      }
    }

    // Count total days tracked from daily logs
    if (logs) {
      const uniqueDates = new Set(logs.map((l: any) => l.log_date))
      totalDaysTracked = uniqueDates.size
      
      // Count period days
      if (logs && logs.length > 0) {
        totalDaysPeriod = logs.filter((l: any) => l.flow_intensity).length
      }
    }

    const statistics = {
      average_cycle_length: averageCycleLength,
      average_period_length: averagePeriodLength,
      cycle_count: cycleCount || cycles?.length || 0,
      total_days_tracked: totalDaysTracked,
      total_period_days: totalDaysPeriod,
    }

    return NextResponse.json({ statistics })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}