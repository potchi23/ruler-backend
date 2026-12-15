import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase/client'

export async function POST(request: Request) {
  const { data: { session} } = await supabase.auth.getSession()

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    // First delete user's associated data from database
    const { error: deleteError } = await supabase
      .from('daily_logs')
      .delete()
      .eq('user_id', session.user.id)

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 })
    }

    // Delete cycles
    const { error: cyclesError } = await supabase
      .from('cycles')
      .delete()
      .eq('user_id', session.user.id)

    if (cyclesError) {
      return NextResponse.json({ error: cyclesError.message }, { status: 500 })
    }

    // Delete daily symptoms
    const { error: symptomsError } = await supabase
      .from('daily_symptoms')
      .delete()
      .eq('user_id', session.user.id)

    if (symptomsError) {
      return NextResponse.json({ error: symptomsError.message }, { status: 500 })
    }

    // Delete symptoms (catalog - only user-specific ones)
    const { error: userSymptomsError } = await supabase
      .from('symptoms')
      .delete()
      .eq('user_id', session.user.id)

    if (userSymptomsError) {
      return NextResponse.json({ error: userSymptomsError.message }, { status: 500 })
    }

    // Delete user settings
    const { error: settingsError } = await supabase
      .from('user_settings')
      .delete()
      .eq('user_id', session.user.id)

    if (settingsError) {
      return NextResponse.json({ error: settingsError.message }, { status: 500 })
    }

    // Then sign out the user
    await supabase.auth.signOut()

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}