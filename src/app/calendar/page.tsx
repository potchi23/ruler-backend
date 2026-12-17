'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAppData } from '@/components/AppProviders'
import PeriodSheet from '@/components/PeriodSheet'
import { ErrorCard, LoadingBlock } from '@/components/Feedback'
import { todayISO } from '@/lib/cycle-calculations'
import { buildCalendarMarks, dayMark } from '@/lib/cycle-calculations/calendar'
import {
  WEEKDAY_INITIALS,
  daysInMonth,
  formatMediumDate,
  formatMonthYear,
  monthStartOffset,
} from '@/lib/format'

export default function CalendarPage() {
  const { cycles, prediction, settings, loading, error, refresh } = useAppData()
  const [today, setToday] = useState<string | null>(null)
  const [cursor, setCursor] = useState<{ year: number; month: number } | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)

  useEffect(() => {
    const t = todayISO()
    setToday(t)
    const date = new Date(`${t}T00:00:00Z`)
    setCursor({ year: date.getUTCFullYear(), month: date.getUTCMonth() })

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      if (params.get('edit') === '1') {
        setSheetOpen(true)
        window.history.replaceState({}, '', '/calendar')
      }
    }
  }, [])

  const grid = useMemo(() => {
    if (!cursor) return null
    const { year, month } = cursor
    const offset = monthStartOffset(year, month)
    const count = daysInMonth(year, month)
    const monthText = String(month + 1).padStart(2, '0')
    const rangeStart = `${year}-${monthText}-01`
    const rangeEnd = `${year}-${monthText}-${String(count).padStart(2, '0')}`
    return { offset, count, year, month, rangeStart, rangeEnd }
  }, [cursor])

  function shiftMonth(delta: number) {
    setCursor((current) => {
      if (!current) return current
      const next = new Date(Date.UTC(current.year, current.month + delta, 1))
      return { year: next.getUTCFullYear(), month: next.getUTCMonth() }
    })
  }

  if (error) {
    return (
      <>
        <p className="title">Calendar</p>
        <ErrorCard message={error} onRetry={refresh} />
      </>
    )
  }

  if (loading || !today || !cursor || !grid || !settings) {
    return (
      <>
        <p className="title">Calendar</p>
        <LoadingBlock lines={2} />
        <div className="skeleton" style={{ height: 280, borderRadius: 18 }} />
      </>
    )
  }

  const { offset, count, year, month, rangeStart, rangeEnd } = grid
  const marks = buildCalendarMarks(
    cycles,
    settings.pregnancy_mode ? null : prediction,
    rangeStart,
    rangeEnd
  )
  const pregnancyMode = settings.pregnancy_mode

  const cells: ReactNode[] = []
  for (let i = 0; i < offset; i++) {
    cells.push(<span key={`blank-${i}`} className="day out" aria-hidden="true" />)
  }
  for (let day = 1; day <= count; day++) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    const mark = dayMark(marks, iso)
    const classes = [
      'day',
      mark === 'period' ? 'p' : '',
      mark === 'predicted' ? 'pp' : '',
      mark === 'ovulation' ? 'o' : '',
      mark === 'fertile' ? 'f' : '',
      iso === today ? 'today' : '',
    ]
      .filter(Boolean)
      .join(' ')
    cells.push(
      <Link key={iso} href={`/daily-tracking?date=${iso}`} className={classes} aria-label={formatMediumDate(iso)}>
        {day}
      </Link>
    )
  }

  const historyText = prediction?.hasData
    ? `Avg. cycle ${prediction.averageCycleLength} days · period ${prediction.averagePeriodLength} days`
    : 'No cycles logged yet'

  return (
    <>
      <div className="row-between" style={{ marginBottom: 10 }}>
        <h1 className="title" style={{ margin: 0 }}>
          {formatMonthYear(year, month)}
        </h1>
        <div className="flex gap-2">
          <button type="button" className="icon-btn" onClick={() => shiftMonth(-1)} aria-label="Previous month">
            ‹
          </button>
          <button type="button" className="icon-btn" onClick={() => shiftMonth(1)} aria-label="Next month">
            ›
          </button>
        </div>
      </div>

      <div className="card">
        <div className="cal">
          {WEEKDAY_INITIALS.map((initial, index) => (
            <span key={`${initial}-${index}`} className="h">
              {initial}
            </span>
          ))}
          {cells}
        </div>
        <div className="leg">
          <span>
            <i style={{ background: 'var(--pink)' }} />
            Period
          </span>
          {!pregnancyMode && (
            <>
              <span>
                <i className="dashed" />
                Predicted
              </span>
              <span>
                <i style={{ background: 'var(--lav2)' }} />
                Fertile
              </span>
              <span>
                <i style={{ background: 'var(--lav)' }} />
                Ovulation
              </span>
            </>
          )}
        </div>
      </div>

      <div className="card">
        <b>Cycle history</b>
        <div className="sm" style={{ marginTop: 2 }}>
          {historyText}
        </div>
        {pregnancyMode ? (
          <div className="sm">Pregnancy mode is on — predictions are paused.</div>
        ) : (
          prediction?.hasData && (
            <div className="sm">
              Based on {prediction.cyclesUsed} logged {prediction.cyclesUsed === 1 ? 'cycle' : 'cycles'} · estimates
              only
            </div>
          )
        )}
      </div>

      <p className="sm" style={{ marginBottom: 10 }}>
        Tap any day to log symptoms for that date.
      </p>

      <button type="button" className="btn" onClick={() => setSheetOpen(true)}>
        Edit period dates
      </button>

      {sheetOpen && (
        <PeriodSheet cycles={cycles} onClose={() => setSheetOpen(false)} onChanged={refresh} />
      )}
    </>
  )
}
