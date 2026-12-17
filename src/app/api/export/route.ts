import { NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { dbError, serverError } from '@/lib/api/responses'

function csvEscape(value: unknown): string {
  if (value === null || value === undefined) return ''
  const text = Array.isArray(value) ? value.join('; ') : typeof value === 'boolean' ? (value ? 'yes' : 'no') : String(value)
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

async function loadAll(db: SupabaseClient) {
  const [settings, cycles, logs, symptoms, links, posts, comments] = await Promise.all([
    db.from('user_settings').select('*').eq('id', 1).maybeSingle(),
    db.from('cycles').select('*').order('start_date', { ascending: true }),
    db.from('daily_logs').select('*').order('log_date', { ascending: true }),
    db.from('symptoms').select('*').order('name', { ascending: true }),
    db.from('daily_symptoms').select('*'),
    db.from('chat_posts').select('*').order('created_at', { ascending: true }),
    db.from('chat_comments').select('*').order('created_at', { ascending: true }),
  ])

  const firstError =
    settings.error ?? cycles.error ?? logs.error ?? symptoms.error ?? links.error ?? posts.error ?? comments.error
  if (firstError) return null

  return {
    settings: settings.data,
    cycles: cycles.data ?? [],
    logs: logs.data ?? [],
    symptoms: symptoms.data ?? [],
    links: links.data ?? [],
    posts: posts.data ?? [],
    comments: comments.data ?? [],
  }
}

export async function GET(request: Request) {
  const format = new URL(request.url).searchParams.get('format') === 'csv' ? 'csv' : 'json'

  try {
    const db = getSupabaseAdmin()
    const data = await loadAll(db)
    if (!data) return serverError()

    if (format === 'json') {
      const payload = { exported_at: new Date().toISOString(), ...data }
      return new NextResponse(JSON.stringify(payload, null, 2), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': 'attachment; filename="ruler-data.json"',
          'Cache-Control': 'no-store',
        },
      })
    }

    const symptomNameById = new Map(
      data.symptoms.map((row: { id: string; name: string }) => [row.id, row.name])
    )
    const symptomsByLog = new Map<string, string[]>()
    for (const link of data.links as { daily_log_id: string; symptom_id: string }[]) {
      const name = symptomNameById.get(link.symptom_id)
      if (!name) continue
      symptomsByLog.set(link.daily_log_id, [...(symptomsByLog.get(link.daily_log_id) ?? []), name])
    }

    type LogRow = {
      id: string
      log_date: string
      flow_intensity: string | null
      pain_level: number | null
      moods: string[] | null
      discharge: string | null
      protected_sex: boolean
      ovulation_test_positive: boolean
      water_glasses: number | null
      sleep_hours: number | null
      workout: boolean
      notes: string | null
    }

    const header = [
      'date',
      'flow_intensity',
      'moods',
      'symptoms',
      'discharge',
      'protected_sex',
      'ovulation_test_positive',
      'water_glasses',
      'sleep_hours',
      'workout',
      'pain_level',
      'notes',
    ]
    const rows = [...(data.logs as LogRow[])]
      .sort((a, b) => (a.log_date < b.log_date ? 1 : -1))
      .map((log) =>
        [
          log.log_date,
          log.flow_intensity,
          log.moods ?? [],
          symptomsByLog.get(log.id) ?? [],
          log.discharge,
          log.protected_sex,
          log.ovulation_test_positive,
          log.water_glasses,
          log.sleep_hours,
          log.workout,
          log.pain_level,
          log.notes,
        ]
          .map(csvEscape)
          .join(',')
      )

    const csv = `${header.join(',')}\r\n${rows.join('\r\n')}\r\n`
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="ruler-logs.csv"',
        'Cache-Control': 'no-store',
      },
    })
  } catch {
    return serverError()
  }
}
