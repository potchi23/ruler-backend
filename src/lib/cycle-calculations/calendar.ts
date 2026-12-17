import {
  addDays,
  diffDays,
  isValidISODate,
  periodLengthOf,
  type CycleData,
  type CyclePrediction,
} from './index'

export interface CalendarMarks {
  period: Set<string>
  predicted: Set<string>
  ovulation: Set<string>
  fertile: Set<string>
}

const MAX_PROJECTED_CYCLES = 24

/**
 * Builds the date sets the calendar and week strip colour in.
 *
 * - `period`: logged period days from cycle records.
 * - `predicted`: estimated future period days.
 * - `ovulation`: estimated ovulation days (current and projected cycles).
 * - `fertile`: estimated fertile window days (current and projected cycles).
 *
 * Pass `prediction = null` to hide all estimates (e.g. pregnancy mode).
 */
export function buildCalendarMarks(
  cycles: CycleData[],
  prediction: CyclePrediction | null,
  rangeStart: string,
  rangeEnd: string
): CalendarMarks {
  const marks: CalendarMarks = {
    period: new Set(),
    predicted: new Set(),
    ovulation: new Set(),
    fertile: new Set(),
  }

  if (!isValidISODate(rangeStart) || !isValidISODate(rangeEnd) || rangeEnd < rangeStart) return marks

  const inRange = (iso: string) => iso >= rangeStart && iso <= rangeEnd

  const addRange = (set: Set<string>, start: string, count: number) => {
    for (let i = 0; i < count; i++) {
      const day = addDays(start, i)
      if (inRange(day)) set.add(day)
    }
  }

  for (const cycle of cycles ?? []) {
    if (!cycle || !isValidISODate(cycle.start_date)) continue
    const length = periodLengthOf(cycle) ?? 1
    addRange(marks.period, cycle.start_date, length)
  }

  if (!prediction || !prediction.hasData || !prediction.lastPeriodStart || !prediction.estimatedNextPeriod) {
    return marks
  }

  const averageCycle = Math.max(15, Math.round(prediction.averageCycleLength))
  const periodDays = Math.max(1, Math.round(prediction.averagePeriodLength))
  const lastStart = prediction.lastPeriodStart
  const referenceOvulation =
    prediction.estimatedOvulation ?? addDays(lastStart, Math.max(averageCycle - 14, 1))
  const ovulationOffset = Math.max(1, diffDays(referenceOvulation, lastStart))

  const addFertileWindow = (ovulation: string) => {
    if (inRange(ovulation)) marks.ovulation.add(ovulation)
    for (let i = -5; i <= 1; i++) {
      const day = addDays(ovulation, i)
      if (inRange(day)) marks.fertile.add(day)
    }
  }

  // Fertile window / ovulation for the current cycle.
  addFertileWindow(referenceOvulation)

  // Projected cycles starting with the estimated next period.
  let start = prediction.estimatedNextPeriod
  for (let i = 0; i < MAX_PROJECTED_CYCLES && start <= rangeEnd; i++) {
    addRange(marks.predicted, start, periodDays)
    addFertileWindow(addDays(start, ovulationOffset))
    start = addDays(start, averageCycle)
  }

  return marks
}

export type DayMark = 'period' | 'predicted' | 'ovulation' | 'fertile' | null

/** Highest-priority mark for a single day. */
export function dayMark(marks: CalendarMarks, date: string): DayMark {
  if (marks.period.has(date)) return 'period'
  if (marks.predicted.has(date)) return 'predicted'
  if (marks.ovulation.has(date)) return 'ovulation'
  if (marks.fertile.has(date)) return 'fertile'
  return null
}
