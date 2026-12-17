import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { chatCategorySchema, chatPostSchema } from '@/lib/validation/chat'
import { badRequest, dbError, serverError } from '@/lib/api/responses'
import type { ChatCategory } from '@/types'

export async function GET(request: Request) {
  const categoryParam = new URL(request.url).searchParams.get('category')
  let category: ChatCategory | null = null

  if (categoryParam && categoryParam !== 'all') {
    const parsed = chatCategorySchema.safeParse(categoryParam)
    if (!parsed.success) return badRequest({ category: ['Unknown category'] })
    category = parsed.data
  }

  try {
    const db = getSupabaseAdmin()
    let query = db.from('chat_posts').select('*').order('created_at', { ascending: false }).limit(100)
    if (category) query = query.eq('category', category)

    const { data: posts, error } = await query
    if (error) return dbError(error)

    const postRows = (posts ?? []) as {
      id: string
      alias: string
      category: ChatCategory
      body: string
      likes: number
      created_at: string
    }[]

    const counts = new Map<string, number>()
    if (postRows.length > 0) {
      const { data: comments, error: commentsError } = await db
        .from('chat_comments')
        .select('post_id')
        .in(
          'post_id',
          postRows.map((p) => p.id)
        )
      if (commentsError) return dbError(commentsError)

      for (const row of comments ?? []) {
        const postId = (row as { post_id: string }).post_id
        counts.set(postId, (counts.get(postId) ?? 0) + 1)
      }
    }

    return NextResponse.json({
      data: postRows.map((post) => ({ ...post, comment_count: counts.get(post.id) ?? 0 })),
    })
  } catch {
    return serverError()
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = chatPostSchema.safeParse(body)
  if (!parsed.success) return badRequest(parsed.error.flatten())

  try {
    const { data, error } = await getSupabaseAdmin()
      .from('chat_posts')
      .insert(parsed.data)
      .select()
      .single()

    if (error) return dbError(error)
    return NextResponse.json({ data: { ...data, comment_count: 0 } }, { status: 201 })
  } catch {
    return serverError()
  }
}
