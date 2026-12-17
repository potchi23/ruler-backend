'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useAppData } from '@/components/AppProviders'
import CycleRing from '@/components/CycleRing'
import WeekStrip from '@/components/WeekStrip'
import { ErrorCard, LoadingBlock } from '@/components/Feedback'
import { addDays, todayISO, type CyclePrediction } from '@/lib/cycle-calculations'
import { buildCalendarMarks } from '@/lib/cycle-calculations/calendar'
import { formatLongDate, formatShortDate } from '@/lib/format'
import type { UserSettings } from '@/types'

function weekStartFor(today: string): string {
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay() // 0 = Sunday
  return addDays(today, -((weekday + 6) % 7))
}

function insightFor(prediction: CyclePrediction | null): { title: string; text: string } {
  if (!prediction || !prediction.hasData || !prediction.currentPhase) {
    return {
      title: 'Log your first period to see insights',
      text: 'Once you add a period start date, Ruler estimates your cycle and shows tips here.',
    }
  }
  switch (prediction.currentPhase) {
    case 'menstruation':
      return {
        title: 'Rest and warmth can ease period cramps',
        text: 'Energy often dips on the heaviest days. Iron-rich foods help replace what you lose during your period.',
      }
    case 'follicular':
      return {
        title: 'Your energy may climb after your period',
        text: 'Many people feel most energetic in the follicular phase — a good time for strength workouts and bigger plans.',
      }
    case 'ovulation':
      return {
        title: 'Why you may feel more energetic around ovulation',
        text: 'Oestrogen peaks just before ovulation, which can lift mood and energy. Some people also notice clearer skin or more discharge.',
      }
    default:
      return {
        title: 'Small routines can help in the luteal phase',
        text: 'After ovulation, hormone shifts can affect mood, sleep and appetite. Gentle movement and regular sleep can help.',
      }
  }
}

function Reminders({
  settings,
  prediction,
  today,
}: {
  settings: UserSettings
  prediction: CyclePrediction | null
  today: string
}) {
  const [pillTaken, setPillTaken] = useState(false)

  useEffect(() => {
    try {
      setPillTaken(window.localStorage.getItem(`ruler-pill-${today}`) === '1')
    } catch {
      setPillTaken(false)
    }
  }, [today])

  const showPeriod =
    settings.notifications_enabled &&
    !settings.pregnancy_mode &&
    prediction?.hasData &&
    prediction.daysUntilNextPeriod !== null &&
    prediction.daysUntilNextPeriod >= 0 &&
    prediction.daysUntilNextPeriod <= 2

  if (!showPeriod && !(settings.pill_reminder && !pillTaken) && !settings.water_reminder) return null

  return (
    <div>
      {showPeriod && prediction && prediction.daysUntilNextPeriod !== null && (
        <div className="banner warn">
          <span>
            🩸 Your period is predicted{' '}
            {prediction.daysUntilNextPeriod === 0
              ? 'today'
              : prediction.daysUntilNextPeriod === 1
                ? 'tomorrow'
                : `in ${prediction.daysUntilNextPeriod} days`}{' '}
            (estimate).
          </span>
        </div>
      )}

      {settings.pill_reminder && !pillTaken && (
        <div className="banner">
          <span>💊 Time for your pill today</span>
          <button
            type="button"
            className="btn-sm soft"
            onClick={() => {
              try {
                window.localStorage.setItem(`ruler-pill-${today}`, '1')
              } catch {
                // ignore storage errors
              }
              setPillTaken(true)
            }}
          >
            Taken
          </button>
        </div>
      )}

      {settings.water_reminder && (
        <div className="banner">
          <span>💧 Don’t forget to log your water today</span>
          <Link href={`/daily-tracking?date=${today}`} className="btn-sm soft">
            Log
          </Link>
        </div>
      )}
    </div>
  )
}

function statusFor(
  prediction: CyclePrediction,
  today: string
): { headline: string; sub: string; warn: boolean } {
  const next = prediction.estimatedNextPeriod ? formatShortDate(prediction.estimatedNextPeriod) : ''
  const days = prediction.daysUntilNextPeriod ?? 0
  const inFertile =
    prediction.estimatedFertileWindow !== null &&
    today >= prediction.estimatedFertileWindow[0] &&
    today <= prediction.estimatedFertileWindow[1]

  if (prediction.isLate) {
    return {
      headline: 'Your period may be late',
      sub: `The estimate was ${next} (${Math.abs(days)} ${Math.abs(days) === 1 ? 'day' : 'days'} ago). Cycles vary — estimates are not exact.`,
      warn: true,
    }
  }

  if (inFertile && prediction.estimatedOvulation) {
    const isOvulationDay =
      prediction.referenceDate === prediction.estimatedOvulation
    return {
      headline: isOvulationDay ? 'Ovulation day (estimated)' : 'Fertile window (estimated)',
      sub: `Ovulation around ${formatShortDate(prediction.estimatedOvulation)} · next period in ${days} days`,
      warn: false,
    }
  }

  if (prediction.currentPhase === 'menstruation') {
    return {
      headline: 'Period day',
      sub: `Cycle day ${prediction.currentCycleDay} · next period in ${days} days`,
      warn: false,
    }
  }

  return {
    headline: 'Next period (estimated)',
    sub: days === 0 ? `Due today · ${next}` : `In ${days} ${days === 1 ? 'day' : 'days'} · ${next}`,
    warn: false,
  }
}

export default function TodayPage() {
  const { cycles, prediction, settings, loading, error, refresh } = useAppData()
  const [today, setToday] = useState<string | null>(null)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    setToday(todayISO())
  }, [])

  if (error) {
    return (
      <>
        <p className="title">Today</p>
        <ErrorCard message={error} onRetry={refresh} />
      </>
    )
  }

  if (loading || !today || !settings) {
    return (
      <>
        <div className="sm" style={{ marginBottom: 4 }}>
          &nbsp;
        </div>
        <p className="title">Hi there 👋</p>
        <LoadingBlock lines={2} />
        <LoadingBlock lines={1} />
        <div className="skeleton" style={{ height: 190, width: 190, borderRadius: '50%', margin: '12px auto' }} />
        <LoadingBlock lines={2} />
      </>
    )
  }

  const name = settings.display_name?.trim()
  const pregnancyMode = settings.pregnancy_mode
  const discrete = settings.anonymous_mode && !revealed
  const effectivePrediction = pregnancyMode ? null : prediction
  const weekStart = weekStartFor(today)
  const marks = buildCalendarMarks(cycles, effectivePrediction, weekStart, addDays(weekStart, 6))
  const insight = insightFor(prediction)

  return (
    <>
      <div className="row-between" style={{ marginBottom: 6, alignItems: 'flex-start' }}>
        <div>
          <div className="sm">{formatLongDate(today)}</div>
          <h1 className="title" style={{ margin: '2px 0 0' }}>
            Hi, {name || 'there'} 👋
          </h1>
        </div>
        <Link href="/settings" className="avatar-btn" aria-label="Settings" title="Settings">
          ⚙
        </Link>
      </div>

      {discrete ? (
        <div className="card" style={{ textAlign: 'center', padding: '24px 16px' }}>
          <div style={{ fontSize: 28 }} aria-hidden="true">
            🕶
          </div>
          <b style={{ display: 'block', marginTop: 6 }}>Discreet mode is on</b>
          <div className="sm" style={{ marginTop: 2, marginBottom: 12 }}>
            Cycle details are hidden on this screen.
          </div>
          <button type="button" className="btn-sm soft" onClick={() => setRevealed(true)}>
            Reveal
          </button>
        </div>
      ) : (
        <>
          {!pregnancyMode && (
            <Reminders settings={settings} prediction={prediction} today={today} />
          )}

          <WeekStrip weekStart={weekStart} today={today} marks={marks} />

          <CycleRing prediction={prediction} paused={pregnancyMode} />

          {pregnancyMode ? (
            <div className="card" style={{ textAlign: 'center' }}>
              <b>Pregnancy mode is on</b>
              <div className="sm" style={{ marginTop: 2 }}>
                Cycle predictions and fertility estimates are paused.
              </div>
            </div>
          ) : prediction && prediction.hasData ? (
            (() => {
              const status = statusFor(prediction, today)
              return (
                <div className={`card${status.warn ? ' card-pink' : ''}`} style={{ textAlign: 'center' }}>
                  <b>{status.headline}</b>
                  <div className="sm" style={{ marginTop: 2 }}>
                    {status.sub}
                  </div>
                </div>
              )
            })()
          ) : (
            <div className="card" style={{ textAlign: 'center' }}>
              <b>Add your first period</b>
              <div className="sm" style={{ marginTop: 2, marginBottom: 10 }}>
                Log when your last period started to see estimates.
              </div>
              <Link href="/calendar?edit=1" className="btn-sm">
                Add period
              </Link>
            </div>
          )}

          <Link href={`/daily-tracking?date=${today}`} className="btn">
            Log symptoms
          </Link>

          <div className="card" style={{ marginTop: 10 }}>
            <div className="sm">Daily insight</div>
            <b style={{ fontSize: 13 }}>{insight.title}</b>
            <div className="sm" style={{ marginTop: 4 }}>
              {insight.text}
            </div>
          </div>

          <p style={{ fontSize: 10, color: 'var(--mute)', textAlign: 'center', margin: '10px 0 0' }}>
            All dates are estimates based on your logged history — not medical advice or contraception.
          </p>
        </>
      )}
    </>
  )
}
