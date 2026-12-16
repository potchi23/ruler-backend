import { NextResponse } from 'next/server'

type DbError = { code?: string }

export function badRequest(details: unknown) {
  return NextResponse.json({ error: 'Invalid input', details }, { status: 400 })
}

export function notFound() {
  return NextResponse.json({ error: 'Not found' }, { status: 404 })
}

export function serverError() {
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
}

export function dbError(error: DbError) {
  // 23505 = unique violation, 23503 = foreign key violation, PGRST116 = no row returned
  if (error.code === '23505') {
    return NextResponse.json({ error: 'A record for this value already exists' }, { status: 409 })
  }
  if (error.code === '23503') {
    return notFound()
  }
  if (error.code === 'PGRST116') {
    return notFound()
  }
  return serverError()
}
