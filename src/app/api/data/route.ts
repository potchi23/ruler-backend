import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { dbError, serverError } from '@/lib/api/responses'

const DEFAULT_SETTINGS = {
  display_name: '',
  average_cycle_length: 28,
  average_period_length: 5,
  notifications_enabled: true,
  anonymous_mode: false,
  pill_reminder: false,
  water_reminder: false,
  pregnancy_mode: false,
}

/** Deletes all cycle, log and chat data and resets settings. */
export async function DELETE() {
  try {
    const db = getSupabaseAdmin()

    for (const table of ['chat_comments', 'chat_posts', 'daily_symptoms', 'daily_logs', 'cycles']) {
      const { error } = await db.from(table).delete().not('id', 'is', null)
      if (error) return dbError(error)
    }

    const { error: settingsError } = await db
      .from('user_settings')
      .update(DEFAULT_SETTINGS)
      .eq('id', 1)
    if (settingsError) return dbError(settingsError)

    return NextResponse.json({ success: true })
  } catch {
    return serverError()
  }
}
