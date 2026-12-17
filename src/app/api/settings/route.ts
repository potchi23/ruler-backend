import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { settingsUpdateSchema } from '@/lib/validation/settings'
import { badRequest, dbError, serverError } from '@/lib/api/responses'

export async function GET() {
  try {
    const db = getSupabaseAdmin()
    const { data, error } = await db.from('user_settings').select('*').eq('id', 1).maybeSingle()
    if (error) return dbError(error)
    if (data) return NextResponse.json({ data })

    const { data: created, error: createError } = await db
      .from('user_settings')
      .upsert({ id: 1 }, { onConflict: 'id', ignoreDuplicates: true })
      .select()
      .maybeSingle()
    if (createError) return dbError(createError)
    if (created) return NextResponse.json({ data: created })

    const { data: fetched, error: fetchError } = await db.from('user_settings').select('*').eq('id', 1).single()
    if (fetchError) return dbError(fetchError)
    return NextResponse.json({ data: fetched })
  } catch {
    return serverError()
  }
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = settingsUpdateSchema.safeParse(body)
  if (!parsed.success) return badRequest(parsed.error.flatten())
  if (Object.keys(parsed.data).length === 0) return badRequest({ form: ['Nothing to update'] })

  try {
    const { data, error } = await getSupabaseAdmin()
      .from('user_settings')
      .upsert({ id: 1, ...parsed.data }, { onConflict: 'id' })
      .select()
      .single()

    if (error) return dbError(error)
    return NextResponse.json({ data })
  } catch {
    return serverError()
  }
}
