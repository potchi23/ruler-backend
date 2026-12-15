import { createClient } from '@supabase/supabase-js'

// These environment variables are configured in Vercel.
// NEVER commit service role keys to frontend repositories.
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)