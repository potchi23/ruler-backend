"use client"

import { useEffect, useState, type FormEvent } from 'react'

type FlowIntensity = 'light' | 'medium' | 'heavy' | 'very_heavy'
type Mood = 'low' | 'medium' | 'high'

const inputClass =
  'w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500'

export default function DailyTrackingPage() {
  const [logDate, setLogDate] = useState('')
  const [flow, setFlow] = useState<FlowIntensity | ''>('')
  const [pain, setPain] = useState('')
  const [mood, setMood] = useState<Mood | ''>('')
  const [energy, setEnergy] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<{ type: 'ok' | 'error'; text: string } | null>(null)

  useEffect(() => {
    // en-CA formats as YYYY-MM-DD in the user's local time zone.
    setLogDate(new Date().toLocaleDateString('en-CA'))
  }, [])

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    setStatus(null)

    const payload = {
      log_date: logDate,
      flow_intensity: flow || undefined,
      pain_level: pain === '' ? undefined : Number(pain),
      mood: mood || undefined,
      energy_level: energy === '' ? undefined : Number(energy),
      notes: notes.trim() || undefined,
    }

    try {
      const res = await fetch('/api/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (res.ok) {
        setStatus({ type: 'ok', text: 'Daily log saved.' })
      } else if (res.status === 409) {
        setStatus({ type: 'error', text: 'A log for this date already exists.' })
      } else {
        setStatus({ type: 'error', text: 'Could not save. Check the values and try again.' })
      }
    } catch {
      setStatus({ type: 'error', text: 'Network error. Please try again.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen p-4">
      <h1 className="text-2xl font-bold mb-4">Daily Tracking</h1>

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2">Date</label>
          <input type="date" value={logDate} onChange={(e) => setLogDate(e.target.value)} className={inputClass} required />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Flow intensity</label>
          <select value={flow} onChange={(e) => setFlow(e.target.value as FlowIntensity | '')} className={inputClass}>
            <option value="">Not recorded</option>
            <option value="light">Light</option>
            <option value="medium">Medium</option>
            <option value="heavy">Heavy</option>
            <option value="very_heavy">Very heavy</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Pain level (0–10)</label>
          <input type="number" min={0} max={10} value={pain} onChange={(e) => setPain(e.target.value)} className={inputClass} />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Mood</label>
          <select value={mood} onChange={(e) => setMood(e.target.value as Mood | '')} className={inputClass}>
            <option value="">Not recorded</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Energy level (1–5)</label>
          <select value={energy} onChange={(e) => setEnergy(e.target.value)} className={inputClass}>
            <option value="">Not recorded</option>
            <option value="1">1 – Very low</option>
            <option value="2">2 – Low</option>
            <option value="3">3 – Moderate</option>
            <option value="4">4 – High</option>
            <option value="5">5 – Very high</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Notes</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className={inputClass} placeholder="Any symptoms or observations…" />
        </div>

        {status && (
          <p className={`text-sm ${status.type === 'ok' ? 'text-green-700' : 'text-red-600'}`}>{status.text}</p>
        )}

        <button type="submit" disabled={saving} className="w-full bg-indigo-600 text-white py-3 px-4 rounded-md hover:opacity-90 disabled:opacity-50">
          {saving ? 'Saving…' : 'Save daily log'}
        </button>
      </form>
    </div>
  )
}
