import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { cycleSchema } from '@/lib/validation/cycle'
import { badRequest, dbError, serverError } from '@/lib/api/responses'

export async function GET() {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('cycles')
      .select('*')
      .order('start_date', { ascending: false })

    if (error) return dbError(error)
    return NextResponse.json({ data })
  } catch {
    return serverError()
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = cycleSchema.safeParse(body)
  if (!parsed.success) return badRequest(parsed.error.flatten())

  try {
    const { data, error } = await getSupabaseAdmin()
      .from('cycles')
      .insert(parsed.data)
      .select()
      .single()

    if (error) return dbError(error)
    return NextResponse.json({ data }, { status: 201 })
  } catch {
    return serverError()
  }
}
