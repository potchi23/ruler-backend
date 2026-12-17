'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Sheet from '@/components/Sheet'
import { ErrorCard, LoadingBlock, Toast } from '@/components/Feedback'
import { apiFetch, errorMessage } from '@/lib/client/api'
import { generateAlias, getStoredAlias, storeAlias } from '@/lib/client/alias'
import { useToast } from '@/lib/client/useToast'
import { formatTimestampShort } from '@/lib/format'
import type { ChatCategory, ChatComment, ChatPost } from '@/types'

const CATEGORIES: { value: 'all' | ChatCategory; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'cycle', label: 'Cycle' },
  { value: 'pregnancy', label: 'Pregnancy' },
  { value: 'wellness', label: 'Wellness' },
]

const LIKED_KEY = 'ruler-chat-liked'

export default function ChatPage() {
  const toast = useToast()

  const [category, setCategory] = useState<'all' | ChatCategory>('all')
  const [posts, setPosts] = useState<ChatPost[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = useState(0)

  const [alias, setAlias] = useState<string | null>(null)
  const [liked, setLiked] = useState<string[]>([])

  const [openPostId, setOpenPostId] = useState<string | null>(null)
  const [comments, setComments] = useState<ChatComment[]>([])
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [commentBusy, setCommentBusy] = useState(false)

  const [composerOpen, setComposerOpen] = useState(false)
  const [composerCategory, setComposerCategory] = useState<ChatCategory>('cycle')
  const [composerBody, setComposerBody] = useState('')
  const [composerBusy, setComposerBusy] = useState(false)
  const [composerError, setComposerError] = useState<string | null>(null)

  useEffect(() => {
    setAlias(getStoredAlias())
    try {
      const stored = window.localStorage.getItem(LIKED_KEY)
      if (stored) {
        const parsed: unknown = JSON.parse(stored)
        if (Array.isArray(parsed)) setLiked(parsed.filter((v): v is string => typeof v === 'string'))
      }
    } catch {
      // ignore storage errors
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    apiFetch<{ data: ChatPost[] }>(`/api/chat${category === 'all' ? '' : `?category=${category}`}`)
      .then((res) => {
        if (cancelled) return
        setPosts(res.data ?? [])
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setError(errorMessage(err))
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [category, reloadNonce])

  async function handleLike(post: ChatPost) {
    if (liked.includes(post.id)) return
    try {
      const res = await apiFetch<{ data: { id: string; likes: number } }>(`/api/chat/${post.id}/like`, {
        method: 'POST',
      })
      setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, likes: res.data.likes } : p)))
      const next = [...liked, post.id]
      setLiked(next)
      try {
        window.localStorage.setItem(LIKED_KEY, JSON.stringify(next))
      } catch {
        // ignore storage errors
      }
    } catch (err) {
      toast.show(errorMessage(err))
    }
  }

  async function toggleComments(postId: string) {
    if (openPostId === postId) {
      setOpenPostId(null)
      return
    }
    setOpenPostId(postId)
    setComments([])
    setCommentText('')
    setCommentsLoading(true)
    try {
      const res = await apiFetch<{ data: ChatComment[] }>(`/api/chat/${postId}/comments`)
      setComments(res.data ?? [])
    } catch (err) {
      toast.show(errorMessage(err))
    } finally {
      setCommentsLoading(false)
    }
  }

  async function submitComment(e: FormEvent<HTMLFormElement>, postId: string) {
    e.preventDefault()
    const body = commentText.trim()
    if (!body || !alias) return
    setCommentBusy(true)
    try {
      const res = await apiFetch<{ data: ChatComment }>(`/api/chat/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ alias, body }),
      })
      setComments((prev) => [...prev, res.data])
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, comment_count: p.comment_count + 1 } : p))
      )
      setCommentText('')
    } catch (err) {
      toast.show(errorMessage(err))
    } finally {
      setCommentBusy(false)
    }
  }

  function openComposer() {
    setComposerBody('')
    setComposerError(null)
    setComposerCategory(category === 'all' ? 'cycle' : category)
    setComposerOpen(true)
  }

  function regenerateAlias() {
    const next = generateAlias()
    setAlias(next)
    storeAlias(next)
  }

  async function submitPost() {
    const body = composerBody.trim()
    if (!body || !alias) return
    setComposerBusy(true)
    setComposerError(null)
    try {
      const res = await apiFetch<{ data: ChatPost }>('/api/chat', {
        method: 'POST',
        body: JSON.stringify({ alias, category: composerCategory, body }),
      })
      if (category !== 'all' && res.data.category !== category) {
        setCategory('all')
      } else {
        setPosts((prev) => [res.data, ...prev])
      }
      setComposerOpen(false)
      toast.show('Posted anonymously')
    } catch (err) {
      setComposerError(errorMessage(err))
    } finally {
      setComposerBusy(false)
    }
  }

  return (
    <>
      <h1 className="title">Secret Chat</h1>

      <div>
        {CATEGORIES.map((item) => (
          <button
            type="button"
            key={item.value}
            className={`chip${category === item.value ? ' on' : ''}`}
            aria-pressed={category === item.value}
            onClick={() => setCategory(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && <ErrorCard message={error} onRetry={() => setReloadNonce((n) => n + 1)} />}

      {!error && loading && posts.length === 0 && <LoadingBlock lines={3} />}

      {!error && !loading && posts.length === 0 && (
        <div className="card" style={{ textAlign: 'center' }}>
          <b>No posts here yet</b>
          <div className="sm" style={{ marginTop: 2 }}>
            Start the conversation — posts are anonymous.
          </div>
        </div>
      )}

      {!error &&
        !loading &&
        posts.map((post) => {
          const isLiked = liked.includes(post.id)
          const isOpen = openPostId === post.id
          return (
            <article key={post.id} className="card post">
              <div className="who">{post.alias}</div>
              <div style={{ whiteSpace: 'pre-wrap' }}>{post.body}</div>
              <div className="meta">
                <button
                  type="button"
                  className={isLiked ? 'liked' : ''}
                  onClick={() => handleLike(post)}
                  aria-label={`Like post by ${post.alias}`}
                  aria-pressed={isLiked}
                >
                  {isLiked ? '♥' : '♡'} {post.likes}
                </button>
                <button
                  type="button"
                  onClick={() => toggleComments(post.id)}
                  aria-expanded={isOpen}
                  aria-label={`Comments on post by ${post.alias}`}
                >
                  {isOpen ? '▾' : '💬'} {post.comment_count}
                </button>
                <span style={{ marginLeft: 'auto', fontSize: 10 }}>
                  {formatTimestampShort(post.created_at)}
                </span>
              </div>

              {isOpen && (
                <div className="thread">
                  {commentsLoading ? (
                    <div className="sm">Loading comments…</div>
                  ) : comments.length === 0 ? (
                    <div className="sm">No comments yet.</div>
                  ) : (
                    comments.map((comment) => (
                      <div key={comment.id} className="comment">
                        <div className="who">{comment.alias}</div>
                        <div>{comment.body}</div>
                      </div>
                    ))
                  )}
                  <form onSubmit={(e) => submitComment(e, post.id)} className="flex gap-2" style={{ marginTop: 8 }}>
                    <input
                      className="input"
                      placeholder="Add a kind comment…"
                      value={commentText}
                      maxLength={1000}
                      onChange={(e) => setCommentText(e.target.value)}
                      aria-label="Comment"
                    />
                    <button type="submit" className="btn-sm" disabled={commentBusy || !commentText.trim()}>
                      {commentBusy ? '…' : 'Send'}
                    </button>
                  </form>
                </div>
              )}
            </article>
          )
        })}

      <button type="button" className="btn" style={{ marginTop: 4 }} onClick={openComposer}>
        + New post
      </button>

      {composerOpen && (
        <Sheet title="New post" onClose={() => setComposerOpen(false)}>
          <div className="sm" style={{ marginBottom: 6 }}>
            Category
          </div>
          <div>
            {CATEGORIES.filter((c) => c.value !== 'all').map((item) => (
              <button
                type="button"
                key={item.value}
                className={`chip${composerCategory === item.value ? ' on' : ''}`}
                onClick={() => setComposerCategory(item.value as ChatCategory)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="sm" style={{ margin: '10px 0 6px' }}>
            Posting as
          </div>
          <div className="row-between" style={{ marginBottom: 10 }}>
            <span className="chip lav on" style={{ margin: 0, cursor: 'default' }}>
              {alias ?? '…'}
            </span>
            <button type="button" className="btn-sm soft" onClick={regenerateAlias}>
              🎲 New alias
            </button>
          </div>

          <label className="input-label" htmlFor="post-body">
            Message
          </label>
          <textarea
            id="post-body"
            className="input"
            rows={4}
            maxLength={1000}
            value={composerBody}
            onChange={(e) => setComposerBody(e.target.value)}
            placeholder="Share anonymously. Please avoid personal details."
          />
          {composerError && <p className="field-error">{composerError}</p>}

          <button
            type="button"
            className="btn"
            style={{ marginTop: 10 }}
            onClick={submitPost}
            disabled={composerBusy || !composerBody.trim() || !alias}
          >
            {composerBusy ? 'Posting…' : 'Post anonymously'}
          </button>
        </Sheet>
      )}

      <Toast message={toast.message} />
    </>
  )
}
