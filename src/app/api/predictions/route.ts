import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase/client'
import { calculateCycle, CycleData } from '@/lib/cycle-calculations'

export async function GET(request: Request) {
  const { data: { session} } = await supabase.auth.getSession()

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    // Fetch cycles for prediction calculations
    const { data: cycles, error } = await supabase
      .from('cycles')
      .select('*')
      .eq('user_id', session.user.id)
      .order('start_date', { ascending: false })
      .limit(6) // Get last 6 cycles for better accuracy

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Fetch daily logs for additional context
    const { data: logs, error: logsError } = await supabase
      .from('daily_logs')
      .select('*')
      .eq('user_id', session.user.id)
      .order('log_date', { ascending: false })

    if (logsError) {
      return NextResponse.json({ error: logsError.message }, { status: 500 })
    }

    // Calculate cycle predictions using the engine
    const result = calculateCycle(cycles as CycleData[], new Date())

    // Add additional context from daily logs
    const predictionData = {
      ...result,
      daysSinceLastPeriod: result.daysSinceLastPeriod,
      daysUntilNextPeriod: result.daysUntilNextPeriod,
      // Add any additional insights from daily logs here
    }

    return NextResponse.json({ prediction: predictionData })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}