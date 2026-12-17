'use client'

import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react'
import { apiFetch, errorMessage } from '@/lib/client/api'
import { useToast } from '@/lib/client/useToast'
import { ErrorCard, LoadingBlock, Toast } from '@/components/Feedback'
import { isValidISODate, todayISO } from '@/lib/cycle-calculations'
import { formatShortDate } from '@/lib/format'
import type { DailyLog, DischargeType, FlowIntensity, MoodTag, Symptom } from '@/types'

const MOOD_OPTIONS: { value: MoodTag; label: string }[] = [
  { value: 'happy', label: '😊 Happy' },
  { value: 'sad', label: '😢 Sad' },
  { value: 'energetic', label: '⚡ Energetic' },
  { value: 'irritable', label: '😤 Irritable' },
  { value: 'calm', label: '😌 Calm' },
  { value: 'anxious', label: '😰 Anxious' },
]

const FLOW_OPTIONS: { value: FlowIntensity; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'medium', label: 'Medium' },
  { value: 'heavy', label: 'Heavy' },
]

const DISCHARGE_OPTIONS: { value: DischargeType; label: string }[] = [
  { value: 'egg_white', label: 'Egg white' },
  { value: 'watery', label: 'Watery' },
  { value: 'creamy', label: 'Creamy' },
]

function displaySymptomName(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1)
}

export default function DailyTrackingPage() {
  const toast = useToast()

  const [date, setDate] = useState('')
  const [today, setToday] = useState('')
  const [symptoms, setSymptoms] = useState<Symptom[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = useState(0)

  const [flow, setFlow] = useState<FlowIntensity | null>(null)
  const [moods, setMoods] = useState<MoodTag[]>([])
  const [discharge, setDischarge] = useState<DischargeType | null>(null)
  const [protectedSex, setProtectedSex] = useState(false)
  const [ovulationPositive, setOvulationPositive] = useState(false)
  const [water, setWater] = useState<number | null>(null)
  const [sleep, setSleep] = useState('')
  const [workout, setWorkout] = useState(false)
  const [notes, setNotes] = useState('')
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([])

  const [addingSymptom, setAddingSymptom] = useState(false)
  const [newSymptomName, setNewSymptomName] = useState('')
  const [symptomBusy, setSymptomBusy] = useState(false)

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  useEffect(() => {
    const t = todayISO()
    setToday(t)
    const param =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('date') : null
    setDate(param && isValidISODate(param) ? param : t)

    apiFetch<{ data: Symptom[] }>('/api/symptoms')
      .then((res) => setSymptoms(res.data ?? []))
      .catch(() => {
        // Symptom list failing should not block logging the rest.
      })
  }, [])

  useEffect(() => {
    if (!date) return
    let cancelled = false
    setLoading(true)
    setLoadError(null)
    setSaveError(null)

    apiFetch<{ data: (DailyLog & { symptom_ids?: string[] }) | null }>(`/api/logs?date=${date}`)
      .then((res) => {
        if (cancelled) return
        const log = res.data
        setFlow(log?.flow_intensity ?? null)
        setMoods(log?.moods ?? [])
        setDischarge(log?.discharge ?? null)
        setProtectedSex(log?.protected_sex ?? false)
        setOvulationPositive(log?.ovulation_test_positive ?? false)
        setWater(log?.water_glasses ?? null)
        setSleep(log?.sleep_hours != null ? String(log.sleep_hours) : '')
        setWorkout(log?.workout ?? false)
        setNotes(log?.notes ?? '')
        setSelectedSymptoms(log?.symptom_ids ?? [])
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setLoadError(errorMessage(err))
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [date, reloadNonce])

  function toggleMood(mood: MoodTag) {
    setMoods((prev) => (prev.includes(mood) ? prev.filter((m) => m !== mood) : [...prev, mood]))
  }

  function toggleSymptom(id: string) {
    setSelectedSymptoms((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]))
  }

  async function handleAddSymptom() {
    const name = newSymptomName.trim()
    if (!name) return

    const existing = symptoms.find((s) => s.name.toLowerCase() === name.toLowerCase())
    if (existing) {
      setSelectedSymptoms((prev) => (prev.includes(existing.id) ? prev : [...prev, existing.id]))
      setNewSymptomName('')
      setAddingSymptom(false)
      return
    }

    setSymptomBusy(true)
    setSaveError(null)
    try {
      const res = await apiFetch<{ data: Symptom }>('/api/symptoms', {
        method: 'POST',
        body: JSON.stringify({ name }),
      })
      setSymptoms((prev) => [...prev, res.data].sort((a, b) => a.name.localeCompare(b.name)))
      setSelectedSymptoms((prev) => [...prev, res.data.id])
      setNewSymptomName('')
      setAddingSymptom(false)
    } catch (err) {
      setSaveError(errorMessage(err))
    } finally {
      setSymptomBusy(false)
    }
  }

  function handleSymptomKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleAddSymptom()
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaveError(null)

    let sleepHours: number | null = null
    if (sleep.trim() !== '') {
      const parsed = Number(sleep)
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 24) {
        setSaveError('Sleep hours must be between 0 and 24.')
        return
      }
      sleepHours = parsed
    }

    const payload = {
      log_date: date,
      flow_intensity: flow,
      moods,
      discharge,
      protected_sex: protectedSex,
      ovulation_test_positive: ovulationPositive,
      water_glasses: water,
      sleep_hours: sleepHours,
      workout,
      notes: notes.trim() || null,
      symptom_ids: selectedSymptoms,
    }

    setSaving(true)
    try {
      const res = await apiFetch<{ data: DailyLog & { symptom_ids?: string[] } }>('/api/logs', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      setSelectedSymptoms(res.data.symptom_ids ?? selectedSymptoms)
      toast.show('Log saved ✓')
    } catch (err) {
      setSaveError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const title =
    date && today
      ? date === today
        ? 'How are you today?'
        : `How were you on ${formatShortDate(date)}?`
      : 'Log symptoms'

  return (
    <>
      <h1 className="title">{title}</h1>

      {date && (
        <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '8px 12px' }}>
          <span className="sm">Day</span>
          <input
            type="date"
            className="input"
            style={{ width: 'auto', padding: '6px 10px', fontSize: 12 }}
            value={date}
            max={today || undefined}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Log date"
          />
        </div>
      )}

      {loadError && <ErrorCard message={loadError} onRetry={() => setReloadNonce((n) => n + 1)} />}

      {!loadError && (loading || !date) && <LoadingBlock lines={4} />}

      {!loadError && !loading && date && (
        <form onSubmit={handleSubmit}>
          <div className="sm" style={{ marginBottom: 6 }}>
            Mood
          </div>
          <div>
            {MOOD_OPTIONS.map((option) => (
              <button
                type="button"
                key={option.value}
                className={`chip${moods.includes(option.value) ? ' on' : ''}`}
                aria-pressed={moods.includes(option.value)}
                onClick={() => toggleMood(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="sm" style={{ margin: '8px 0 6px' }}>
            Symptoms
          </div>
          <div>
            {symptoms.map((symptom) => (
              <button
                type="button"
                key={symptom.id}
                className={`chip lav${selectedSymptoms.includes(symptom.id) ? ' on' : ''}`}
                aria-pressed={selectedSymptoms.includes(symptom.id)}
                onClick={() => toggleSymptom(symptom.id)}
              >
                {displaySymptomName(symptom.name)}
              </button>
            ))}
            {!addingSymptom && (
              <button type="button" className="chip chip-add" onClick={() => setAddingSymptom(true)}>
                + Add symptom
              </button>
            )}
          </div>
          {addingSymptom && (
            <div className="flex gap-2" style={{ marginBottom: 8 }}>
              <input
                className="input"
                placeholder="Symptom name"
                value={newSymptomName}
                maxLength={100}
                onChange={(e) => setNewSymptomName(e.target.value)}
                onKeyDown={handleSymptomKeyDown}
                aria-label="New symptom name"
              />
              <button
                type="button"
                className="btn-sm"
                onClick={handleAddSymptom}
                disabled={symptomBusy || !newSymptomName.trim()}
              >
                {symptomBusy ? '…' : 'Add'}
              </button>
              <button
                type="button"
                className="btn-sm ghost"
                onClick={() => {
                  setAddingSymptom(false)
                  setNewSymptomName('')
                }}
              >
                Cancel
              </button>
            </div>
          )}

          <div className="sm" style={{ margin: '8px 0 6px' }}>
            Flow
          </div>
          <div>
            {FLOW_OPTIONS.map((option) => (
              <button
                type="button"
                key={option.value}
                className={`chip${flow === option.value ? ' on' : ''}`}
                aria-pressed={flow === option.value}
                onClick={() => setFlow(flow === option.value ? null : option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="sm" style={{ margin: '8px 0 6px' }}>
            Discharge &amp; sex
          </div>
          <div>
            {DISCHARGE_OPTIONS.map((option) => (
              <button
                type="button"
                key={option.value}
                className={`chip lav${discharge === option.value ? ' on' : ''}`}
                aria-pressed={discharge === option.value}
                onClick={() => setDischarge(discharge === option.value ? null : option.value)}
              >
                {option.label}
              </button>
            ))}
            <button
              type="button"
              className={`chip lav${protectedSex ? ' on' : ''}`}
              aria-pressed={protectedSex}
              onClick={() => setProtectedSex((v) => !v)}
            >
              Protected sex
            </button>
            <button
              type="button"
              className={`chip lav${ovulationPositive ? ' on' : ''}`}
              aria-pressed={ovulationPositive}
              onClick={() => setOvulationPositive((v) => !v)}
            >
              Ovulation test +
            </button>
          </div>

          <div className="sm" style={{ margin: '8px 0 6px' }}>
            Lifestyle
          </div>
          <div>
            <button
              type="button"
              className={`chip${water ? ' on' : ''}`}
              onClick={() => setWater((current) => (current === null ? 1 : current >= 8 ? 0 : current + 1))}
              aria-label={`Water: ${water ?? 0} of 8 glasses. Tap to add a glass.`}
              title="Tap to add a glass (tap at 8 to reset)"
            >
              💧 Water {water ?? 0}/8
            </button>
            <span className="chip">
              😴 Sleep{' '}
              <input
                type="number"
                className="sleep-input"
                min={0}
                max={14}
                step={0.5}
                value={sleep}
                onChange={(e) => setSleep(e.target.value)}
                aria-label="Hours slept"
              />
              h
            </span>
            <button
              type="button"
              className={`chip lav${workout ? ' on' : ''}`}
              aria-pressed={workout}
              onClick={() => setWorkout((v) => !v)}
            >
              🏃 Workout
            </button>
          </div>

          <div className="sm" style={{ margin: '8px 0 6px' }}>
            Notes
          </div>
          <textarea
            className="input"
            rows={3}
            maxLength={2000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Anything else you want to remember…"
            aria-label="Notes"
          />

          {saveError && (
            <p className="field-error" role="alert">
              {saveError}
            </p>
          )}

          <button type="submit" className="btn" style={{ marginTop: 10 }} disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </form>
      )}

      <Toast message={toast.message} />
    </>
  )
}
