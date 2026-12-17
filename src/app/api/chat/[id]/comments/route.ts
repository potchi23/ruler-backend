import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { chatCommentSchema } from '@/lib/validation/chat'
import { badRequest, dbError, notFound, serverError } from '@/lib/api/responses'

type Context = { params: Promise<{ id: string }> }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function GET(_request: Request, context: Context) {
  const { id } = await context.params
  if (!UUID.test(id)) return notFound()

  try {
    const { data, error } = await getSupabaseAdmin()
      .from('chat_comments')
      .select('*')
      .eq('post_id', id)
      .order('created_at', { ascending: true })
      .limit(200)

    if (error) return dbError(error)
    return NextResponse.json({ data })
  } catch {
    return serverError()
  }
}

export async function POST(request: Request, context: Context) {
  const { id } = await context.params
  if (!UUID.test(id)) return notFound()

  const body = await request.json().catch(() => null)
  const parsed = chatCommentSchema.safeParse(body)
  if (!parsed.success) return badRequest(parsed.error.flatten())

  try {
    const db = getSupabaseAdmin()
    const { data: post, error: postError } = await db.from('chat_posts').select('id').eq('id', id).maybeSingle()
    if (postError) return dbError(postError)
    if (!post) return notFound()

    const { data, error } = await db
      .from('chat_comments')
      .insert({ post_id: id, ...parsed.data })
      .select()
      .single()

    if (error) return dbError(error)
    return NextResponse.json({ data }, { status: 201 })
  } catch {
    return serverError()
  }
}
