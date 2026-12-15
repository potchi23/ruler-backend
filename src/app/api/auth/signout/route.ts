import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

const supabase = createClient(supabaseUrl, supabaseAnonKey)

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const redirectTo = new URL(requestUrl.pathname, process.env.NEXT_PUBLIC_SUPABASE_URL!)

  await supabase.auth.signOut()

  return NextResponse.redirect(redirectTo)
}