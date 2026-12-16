import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { calculateCycle, type CycleData } from '@/lib/cycle-calculations'
import { dbError, serverError } from '@/lib/api/responses'

export async function GET() {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('cycles')
      .select('*')
      .order('start_date', { ascending: false })
      .limit(12)

    if (error) return dbError(error)

    // The engine expects oldest-first history.
    const cycles = ((data ?? []) as CycleData[]).slice().reverse()
    const prediction = calculateCycle(cycles, new Date())

    return NextResponse.json({
      prediction,
      disclaimer:
        'Estimates based on your logged history. Not medical advice and not a method of contraception.',
    })
  } catch {
    return serverError()
  }
}
