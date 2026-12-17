/**
 * Cycle Calculation Engine for Ruler.
 *
 * Pure functions that turn logged cycle starts into estimates: averages,
 * next period, fertile window, ovulation, current cycle day and phase.
 *
 * Everything here is an estimate from the logged history. It is not medical
 * advice and must not be presented as contraception or pregnancy prevention.
 */

export type CyclePhase = 'menstruation' | 'follicular' | 'ovulation' | 'luteal'
export type PredictionConfidence = 'none' | 'low' | 'medium' | 'high'

export interface CycleData {
  id: string
  start_date: string
  end_date: string | null
  cycle_length?: number | null
  period_length: number | null
  notes?: string | null
}

export interface CycleDefaults {
  /** Used only when there is not enough logged history to compute an average. */
  defaultCycleLength?: number
  defaultPeriodLength?: number
}

export interface CyclePrediction {
  hasData: boolean
  /** ISO date (YYYY-MM-DD) the prediction was made for. */
  referenceDate: string
  currentCycleDay: number | null
  currentPhase: CyclePhase | null
  lastPeriodStart: string | null
  estimatedNextPeriod: string | null
  estimatedOvulation: string | null
  /** [first fertile day, last fertile day] */
  estimatedFertileWindow: [string, string] | null
  averageCycleLength: number
  averagePeriodLength: number
  /** Standard deviation of recorded cycle lengths, in days. */
  cycleLengthVariability: number | null
  /** Recent cycle lengths (start-to-start), oldest first. */
  cycleLengths: number[]
  cyclesUsed: number
  confidence: PredictionConfidence
  /** Negative when the estimated period date has already passed. */
  daysUntilNextPeriod: number | null
  isLate: boolean
}

const DAY_MS = 86_400_000
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const DEFAULT_CYCLE_LENGTH = 28
const DEFAULT_PERIOD_LENGTH = 5
const MIN_CYCLE_LENGTH = 15
const MAX_CYCLE_LENGTH = 60
const PLAUSIBLE_CYCLE_MIN = 15
const PLAUSIBLE_CYCLE_MAX = 90
const MAX_INTERVALS = 6
const LUTEAL_PHASE_DAYS = 14
const FERTILE_DAYS_BEFORE_OVULATION = 5
const FERTILE_DAYS_AFTER_OVULATION = 1

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n)
}

export function isValidISODate(value: unknown): value is string {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const ms = Date.UTC(y, m - 1, d)
  const dt = new Date(ms)
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

function dateToUTC(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

function utcToISO(ms: number): string {
  const dt = new Date(ms)
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`
}

/** Adds (or subtracts) whole calendar days to an ISO date string. */
export function addDays(iso: string, days: number): string {
  return utcToISO(dateToUTC(iso) + days * DAY_MS)
}

/** Whole days from `b` to `a` (a - b). */
export function diffDays(a: string, b: string): number {
  return Math.round((dateToUTC(a) - dateToUTC(b)) / DAY_MS)
}

/** Today's date in the local time zone as YYYY-MM-DD. */
export function todayISO(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** Length of a logged period in days: uses period_length, or derives it from end_date. */
export function periodLengthOf(cycle: Pick<CycleData, 'start_date' | 'end_date' | 'period_length'>): number | null {
  if (typeof cycle.period_length === 'number' && Number.isFinite(cycle.period_length) && cycle.period_length > 0) {
    return Math.round(cycle.period_length)
  }
  if (
    isValidISODate(cycle.start_date) &&
    typeof cycle.end_date === 'string' &&
    isValidISODate(cycle.end_date)
  ) {
    const days = diffDays(cycle.end_date, cycle.start_date) + 1
    if (days >= 1) return days
  }
  return null
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function mean(values: number[]): number {
  return values.reduce((sum, v) => sum + v, 0) / values.length
}

function standardDeviation(values: number[]): number | null {
  if (values.length < 2) return null
  const m = mean(values)
  const variance = mean(values.map((v) => (v - m) ** 2))
  return round1(Math.sqrt(variance))
}

function clampDefault(value: number | undefined, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  const rounded = Math.round(value)
  if (rounded < min || rounded > max) return fallback
  return rounded
}

function normaliseCycles(cycles: CycleData[]): CycleData[] {
  const byStart = new Map<string, CycleData>()
  for (const cycle of cycles ?? []) {
    if (!cycle || !isValidISODate(cycle.start_date)) continue
    byStart.set(cycle.start_date, cycle)
  }
  return [...byStart.values()].sort((a, b) => (a.start_date < b.start_date ? -1 : 1))
}

/**
 * Calculates cycle estimates from recorded cycles.
 *
 * @param cycles Cycle records in any order. Invalid or duplicate start dates are ignored.
 * @param referenceDate ISO date to calculate for (defaults to today, local time).
 * @param defaults Fallback values when there is not enough history to personalise.
 */
export function calculateCycle(
  cycles: CycleData[],
  referenceDate: string = todayISO(),
  defaults: CycleDefaults = {}
): CyclePrediction {
  const fallbackCycle = clampDefault(
    defaults.defaultCycleLength,
    MIN_CYCLE_LENGTH,
    MAX_CYCLE_LENGTH,
    DEFAULT_CYCLE_LENGTH
  )
  const fallbackPeriod = clampDefault(defaults.defaultPeriodLength, 1, 14, DEFAULT_PERIOD_LENGTH)
  const today = isValidISODate(referenceDate) ? referenceDate : todayISO()

  const sorted = normaliseCycles(cycles)

  if (sorted.length === 0) {
    return {
      hasData: false,
      referenceDate: today,
      currentCycleDay: null,
      currentPhase: null,
      lastPeriodStart: null,
      estimatedNextPeriod: null,
      estimatedOvulation: null,
      estimatedFertileWindow: null,
      averageCycleLength: fallbackCycle,
      averagePeriodLength: fallbackPeriod,
      cycleLengthVariability: null,
      cycleLengths: [],
      cyclesUsed: 0,
      confidence: 'none',
      daysUntilNextPeriod: null,
      isLate: false,
    }
  }

  // Cycle lengths come from the gap between consecutive period start dates.
  const intervals: number[] = []
  for (let i = 1; i < sorted.length; i++) {
    const length = diffDays(sorted[i].start_date, sorted[i - 1].start_date)
    if (length >= PLAUSIBLE_CYCLE_MIN && length <= PLAUSIBLE_CYCLE_MAX) {
      intervals.push(length)
    }
  }
  const cycleLengths = intervals.slice(-MAX_INTERVALS)

  const periodLengths = sorted
    .map((c) => periodLengthOf(c))
    .filter((v): v is number => v !== null && v >= 1 && v <= 20)
    .slice(-MAX_INTERVALS)

  const averageCycleLength = cycleLengths.length > 0 ? round1(mean(cycleLengths)) : fallbackCycle
  const stepDays = Math.max(MIN_CYCLE_LENGTH, Math.round(averageCycleLength))
  const averagePeriodLength = periodLengths.length > 0 ? round1(mean(periodLengths)) : fallbackPeriod
  const periodDays = Math.max(1, Math.round(averagePeriodLength))

  const lastPeriodStart = sorted[sorted.length - 1].start_date
  const currentCycleDay = Math.max(1, diffDays(today, lastPeriodStart) + 1)

  const estimatedNextPeriod = addDays(lastPeriodStart, stepDays)
  const daysUntilNextPeriod = diffDays(estimatedNextPeriod, today)
  const isLate = daysUntilNextPeriod < 0

  // Ovulation is estimated from the typical luteal phase (about 14 days before
  // the next period), not fixed to a particular cycle day for everyone.
  const ovulationOffset = Math.max(stepDays - LUTEAL_PHASE_DAYS, Math.min(8, Math.max(1, stepDays - 1)))
  const estimatedOvulation = addDays(lastPeriodStart, ovulationOffset)
  const fertileStart = addDays(estimatedOvulation, -FERTILE_DAYS_BEFORE_OVULATION)
  const fertileEnd = addDays(estimatedOvulation, FERTILE_DAYS_AFTER_OVULATION)

  let currentPhase: CyclePhase
  if (currentCycleDay <= periodDays) {
    currentPhase = 'menstruation'
  } else if (today >= fertileStart && today <= fertileEnd) {
    currentPhase = 'ovulation'
  } else if (today < fertileStart) {
    currentPhase = 'follicular'
  } else {
    currentPhase = 'luteal'
  }

  const confidence: PredictionConfidence =
    cycleLengths.length >= 3 ? 'high' : cycleLengths.length === 2 ? 'medium' : 'low'

  return {
    hasData: true,
    referenceDate: today,
    currentCycleDay,
    currentPhase,
    lastPeriodStart,
    estimatedNextPeriod,
    estimatedOvulation,
    estimatedFertileWindow: [fertileStart, fertileEnd],
    averageCycleLength,
    averagePeriodLength,
    cycleLengthVariability: standardDeviation(cycleLengths),
    cycleLengths,
    cyclesUsed: sorted.length,
    confidence,
    daysUntilNextPeriod,
    isLate,
  }
}
