import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { dbError, notFound, serverError } from '@/lib/api/responses'

type Context = { params: Promise<{ id: string }> }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function POST(_request: Request, context: Context) {
  const { id } = await context.params
  if (!UUID.test(id)) return notFound()

  try {
    const db = getSupabaseAdmin()
    const { data: existing, error: fetchError } = await db
      .from('chat_posts')
      .select('likes')
      .eq('id', id)
      .maybeSingle()

    if (fetchError) return dbError(fetchError)
    if (!existing) return notFound()

    const { data, error } = await db
      .from('chat_posts')
      .update({ likes: (existing.likes ?? 0) + 1 })
      .eq('id', id)
      .select('id, likes')
      .single()

    if (error) return dbError(error)
    return NextResponse.json({ data })
  } catch {
    return serverError()
  }
}
