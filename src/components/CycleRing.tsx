'use client'

import { diffDays, type CyclePrediction } from '@/lib/cycle-calculations'

const PHASE_LABELS: Record<string, string> = {
  menstruation: 'Period day',
  follicular: 'Follicular phase',
  ovulation: 'Fertile window',
  luteal: 'Luteal phase',
}

export default function CycleRing({
  prediction,
  paused,
}: {
  prediction: CyclePrediction | null
  paused?: boolean
}) {
  if (paused) {
    return (
      <div className="ring-wrap">
        <div className="ring" style={{ background: 'conic-gradient(var(--lav2) 0 100%)' }}>
          <div className="ring-inner">
            <span className="sm">Pregnancy mode</span>
            <b aria-hidden="true">🤰</b>
            <span className="ring-phase follicular">Estimates paused</span>
          </div>
        </div>
      </div>
    )
  }

  if (!prediction || !prediction.hasData || !prediction.lastPeriodStart) {
    return (
      <div className="ring-wrap">
        <div className="ring" style={{ background: 'conic-gradient(var(--lav2) 0 100%)' }}>
          <div className="ring-inner">
            <span className="sm">Cycle day</span>
            <b>—</b>
            <span className="ring-phase follicular">No data yet</span>
          </div>
        </div>
      </div>
    )
  }

  const cycleLength = Math.max(15, Math.round(prediction.averageCycleLength))
  const periodDays = Math.min(cycleLength, Math.max(1, Math.round(prediction.averagePeriodLength)))
  const lastStart = prediction.lastPeriodStart

  let fertileStart = periodDays
  let fertileEnd = periodDays
  if (prediction.estimatedFertileWindow) {
    fertileStart = Math.max(periodDays, Math.min(cycleLength, diffDays(prediction.estimatedFertileWindow[0], lastStart)))
    fertileEnd = Math.max(
      fertileStart,
      Math.min(cycleLength, diffDays(prediction.estimatedFertileWindow[1], lastStart) + 1)
    )
  }

  const pct = (days: number) => Math.round((days / cycleLength) * 1000) / 10
  const p1 = pct(periodDays)
  const p2 = pct(fertileStart)
  const p3 = pct(fertileEnd)
  const gradient = `conic-gradient(var(--pink) 0 ${p1}%, var(--lav2) ${p1}% ${p2}%, var(--lav) ${p2}% ${p3}%, var(--lav2) ${p3}% 100%)`

  const phase = prediction.currentPhase ?? 'luteal'
  let phaseLabel = PHASE_LABELS[phase] ?? 'Cycle'
  if (phase === 'ovulation') {
    phaseLabel =
      prediction.estimatedOvulation && prediction.referenceDate === prediction.estimatedOvulation
        ? 'Ovulation day'
        : 'Fertile window'
  } else if (phase === 'menstruation') {
    phaseLabel = prediction.isLate ? 'Period' : 'Period'
  } else if (phase === 'luteal' && prediction.isLate) {
    phaseLabel = 'Period is late'
  }

  return (
    <div className="ring-wrap">
      <div className="ring" style={{ background: gradient }}>
        <div className="ring-inner">
          <span className="sm">Cycle day</span>
          <b>{prediction.currentCycleDay ?? '—'}</b>
          <span className={`ring-phase ${phase}`}>{phaseLabel}</span>
        </div>
      </div>
    </div>
  )
}
