import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { badRequest, dbError, serverError } from '@/lib/api/responses'

const symptomSchema = z.object({
  name: z.string().trim().min(1).max(100),
  category: z.string().trim().max(100).nullable().optional(),
  description: z.string().trim().max(500).nullable().optional(),
})

export async function GET() {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('symptoms')
      .select('*')
      .order('category', { ascending: true })
      .order('name', { ascending: true })

    if (error) return dbError(error)
    return NextResponse.json({ data })
  } catch {
    return serverError()
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = symptomSchema.safeParse(body)
  if (!parsed.success) return badRequest(parsed.error.flatten())

  try {
    const { data, error } = await getSupabaseAdmin()
      .from('symptoms')
      .insert({ ...parsed.data, category: parsed.data.category ?? 'custom' })
      .select()
      .single()

    if (error) return dbError(error)
    return NextResponse.json({ data }, { status: 201 })
  } catch {
    return serverError()
  }
}
