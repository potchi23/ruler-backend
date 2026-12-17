'use client'

import { useState, type FormEvent } from 'react'
import Sheet from './Sheet'
import { apiFetch, errorMessage } from '@/lib/client/api'
import { addDays, diffDays, periodLengthOf, todayISO } from '@/lib/cycle-calculations'
import { formatDateRange } from '@/lib/format'
import type { Cycle } from '@/types'

type Mode = { kind: 'list' } | { kind: 'form'; editingId: string | null }

export default function PeriodSheet({
  cycles,
  onClose,
  onChanged,
}: {
  cycles: Cycle[]
  onClose: () => void
  onChanged: () => Promise<void> | void
}) {
  const [mode, setMode] = useState<Mode>({ kind: 'list' })
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const today = todayISO()
  const sorted = [...cycles].sort((a, b) => b.start_date.localeCompare(a.start_date))

  function openNew() {
    setStartDate(today)
    setEndDate('')
    setNotes('')
    setError(null)
    setMode({ kind: 'form', editingId: null })
  }

  function openEdit(cycle: Cycle) {
    setStartDate(cycle.start_date)
    const length = periodLengthOf(cycle)
    setEndDate(cycle.end_date ?? (length && length > 1 ? addDays(cycle.start_date, length - 1) : ''))
    setNotes(cycle.notes ?? '')
    setError(null)
    setMode({ kind: 'form', editingId: cycle.id })
  }

  function cycleRange(cycle: Cycle): string {
    const length = periodLengthOf(cycle)
    const end = cycle.end_date ?? (length && length > 1 ? addDays(cycle.start_date, length - 1) : cycle.start_date)
    return formatDateRange(cycle.start_date, end)
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    if (!startDate) {
      setError('Choose a start date.')
      return
    }
    if (startDate > today) {
      setError('Start date cannot be in the future.')
      return
    }
    if (endDate && endDate < startDate) {
      setError('End date must be on or after the start date.')
      return
    }

    const payload = {
      start_date: startDate,
      end_date: endDate || null,
      notes: notes.trim() || null,
    }

    setSaving(true)
    try {
      if (mode.kind === 'form' && mode.editingId) {
        await apiFetch(`/api/cycles/${mode.editingId}`, { method: 'PATCH', body: JSON.stringify(payload) })
      } else {
        await apiFetch('/api/cycles', { method: 'POST', body: JSON.stringify(payload) })
      }
      await onChanged()
      setMode({ kind: 'list' })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    setDeleting(true)
    setError(null)
    try {
      await apiFetch(`/api/cycles/${id}`, { method: 'DELETE' })
      await onChanged()
      setPendingDelete(null)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setDeleting(false)
    }
  }

  const periodLengthPreview =
    endDate && startDate && endDate >= startDate ? diffDays(endDate, startDate) + 1 : startDate ? 1 : null

  return (
    <Sheet title={mode.kind === 'form' ? (mode.editingId ? 'Edit period' : 'Add period') : 'Edit period dates'} onClose={onClose}>
      {error && (
        <p className="field-error" role="alert" style={{ marginBottom: 8 }}>
          {error}
        </p>
      )}

      {mode.kind === 'list' && (
        <>
          <p className="sm" style={{ marginBottom: 10 }}>
            Add the first day of each period. End date is optional.
          </p>

          {sorted.length === 0 && (
            <div className="card" style={{ textAlign: 'center' }}>
              <div className="sm">No periods logged yet.</div>
            </div>
          )}

          {sorted.map((cycle) => (
            <div key={cycle.id} className="card" style={{ padding: '10px 12px' }}>
              <div className="row-between">
                <div>
                  <b style={{ fontSize: 13 }}>{cycleRange(cycle)}</b>
                  <div className="sm">
                    Period length: {periodLengthOf(cycle) ?? 1} {periodLengthOf(cycle) === 1 ? 'day' : 'days'}
                  </div>
                  {cycle.notes && <div className="sm" style={{ marginTop: 2 }}>{cycle.notes}</div>}
                </div>
                {pendingDelete !== cycle.id && (
                  <div className="flex gap-2">
                    <button type="button" className="btn-sm soft" onClick={() => openEdit(cycle)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn-sm danger"
                      onClick={() => setPendingDelete(cycle.id)}
                      aria-label={`Delete period starting ${cycle.start_date}`}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
              {pendingDelete === cycle.id && (
                <div className="row-between" style={{ marginTop: 8 }}>
                  <span className="sm">Delete this period?</span>
                  <div className="flex gap-2">
                    <button type="button" className="btn-sm ghost" onClick={() => setPendingDelete(null)} disabled={deleting}>
                      Cancel
                    </button>
                    <button type="button" className="btn-sm danger" onClick={() => handleDelete(cycle.id)} disabled={deleting}>
                      {deleting ? 'Deleting…' : 'Confirm'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}

          <button type="button" className="btn" style={{ marginTop: 4 }} onClick={openNew}>
            + Add period
          </button>
        </>
      )}

      {mode.kind === 'form' && (
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="input-label" htmlFor="period-start">
              First day
            </label>
            <input
              id="period-start"
              type="date"
              className="input"
              value={startDate}
              max={today}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="input-label" htmlFor="period-end">
              Last day (optional)
            </label>
            <input
              id="period-end"
              type="date"
              className="input"
              value={endDate}
              min={startDate || undefined}
              max={today}
              onChange={(e) => setEndDate(e.target.value)}
            />
            <div className="sm" style={{ marginTop: 4 }}>
              {periodLengthPreview
                ? `Period length: ${periodLengthPreview} ${periodLengthPreview === 1 ? 'day' : 'days'}`
                : 'Leave empty for a single day.'}
            </div>
          </div>
          <div>
            <label className="input-label" htmlFor="period-notes">
              Notes (optional)
            </label>
            <input
              id="period-notes"
              type="text"
              className="input"
              value={notes}
              maxLength={2000}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Anything to remember about this period"
            />
          </div>
          <div className="flex gap-2" style={{ marginTop: 4 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setMode({ kind: 'list' })} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      )}
    </Sheet>
  )
}
