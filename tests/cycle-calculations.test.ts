import {
  addDays,
  calculateCycle,
  diffDays,
  periodLengthOf,
  todayISO,
  type CycleData,
} from '@/lib/cycle-calculations'
import { buildCalendarMarks, dayMark } from '@/lib/cycle-calculations/calendar'

function cycle(id: string, start_date: string, period_length: number | null = 5, end_date: string | null = null): CycleData {
  return { id, start_date, end_date, period_length }
}

describe('date helpers', () => {
  it('adds and subtracts days across months and years', () => {
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29')
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29')
    expect(addDays('2024-12-31', 1)).toBe('2025-01-01')
  })

  it('computes whole day differences', () => {
    expect(diffDays('2024-01-29', '2024-01-01')).toBe(28)
    expect(diffDays('2024-01-01', '2024-01-29')).toBe(-28)
  })

  it('todayISO returns a valid local date', () => {
    expect(todayISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('derives period length from end_date when period_length is missing', () => {
    expect(periodLengthOf({ start_date: '2024-01-01', end_date: '2024-01-05', period_length: null })).toBe(5)
    expect(periodLengthOf({ start_date: '2024-01-01', end_date: null, period_length: 4 })).toBe(4)
    expect(periodLengthOf({ start_date: '2024-01-01', end_date: null, period_length: null })).toBeNull()
  })
})

describe('Cycle calculation engine', () => {
  describe('with no cycle data', () => {
    it('returns safe defaults and no estimates', () => {
      const result = calculateCycle([], '2024-02-15')

      expect(result.hasData).toBe(false)
      expect(result.currentCycleDay).toBeNull()
      expect(result.estimatedNextPeriod).toBeNull()
      expect(result.averageCycleLength).toBe(28)
      expect(result.averagePeriodLength).toBe(5)
      expect(result.confidence).toBe('none')
      expect(result.daysUntilNextPeriod).toBeNull()
    })

    it('uses fallback defaults from settings when given', () => {
      const result = calculateCycle([], '2024-02-15', { defaultCycleLength: 30, defaultPeriodLength: 4 })
      expect(result.averageCycleLength).toBe(30)
      expect(result.averagePeriodLength).toBe(4)
    })
  })

  describe('with a single cycle', () => {
    it('counts cycle day 1 on the start date', () => {
      const result = calculateCycle([cycle('1', '2024-03-01')], '2024-03-01')
      expect(result.hasData).toBe(true)
      expect(result.currentCycleDay).toBe(1)
      expect(result.currentPhase).toBe('menstruation')
      expect(result.confidence).toBe('low')
      expect(result.averageCycleLength).toBe(28)
      expect(result.estimatedNextPeriod).toBe('2024-03-29')
    })
  })

  describe('with 3+ cycles', () => {
    // Starts every 28 days.
    const cycles = [
      cycle('1', '2024-01-01'),
      cycle('2', '2024-01-29'),
      cycle('3', '2024-02-26'),
      cycle('4', '2024-03-25'),
    ]

    it('averages cycle and period lengths from history rather than defaults', () => {
      const result = calculateCycle(cycles, '2024-04-01', { defaultCycleLength: 35 })
      expect(result.averageCycleLength).toBe(28)
      expect(result.averagePeriodLength).toBe(5)
      expect(result.cyclesUsed).toBe(4)
      expect(result.cycleLengths).toEqual([28, 28, 28])
      expect(result.confidence).toBe('high')
      expect(result.cycleLengthVariability).toBe(0)
    })

    it('estimates next period and countdown', () => {
      const result = calculateCycle(cycles, '2024-04-10')
      // Last start 2024-03-25 + 28 days = 2024-04-22.
      expect(result.lastPeriodStart).toBe('2024-03-25')
      expect(result.estimatedNextPeriod).toBe('2024-04-22')
      expect(result.daysUntilNextPeriod).toBe(12)
      expect(result.isLate).toBe(false)
      expect(result.currentCycleDay).toBe(17)
    })

    it('estimates ovulation from the luteal phase and builds a fertile window', () => {
      const result = calculateCycle(cycles, '2024-04-10')
      // 14 days before next period (2024-04-22) = 2024-04-08.
      expect(result.estimatedOvulation).toBe('2024-04-08')
      expect(result.estimatedFertileWindow).toEqual(['2024-04-03', '2024-04-09'])
    })

    it('reports the phase from the current day and window', () => {
      expect(calculateCycle(cycles, '2024-03-26').currentPhase).toBe('menstruation') // cycle day 2
      expect(calculateCycle(cycles, '2024-04-01').currentPhase).toBe('follicular') // cycle day 8
      expect(calculateCycle(cycles, '2024-04-08').currentPhase).toBe('ovulation') // ovulation day
      expect(calculateCycle(cycles, '2024-04-15').currentPhase).toBe('luteal')
    })

    it('flags a late period when the estimate has passed', () => {
      const result = calculateCycle(cycles, '2024-04-25')
      expect(result.estimatedNextPeriod).toBe('2024-04-22')
      expect(result.daysUntilNextPeriod).toBe(-3)
      expect(result.isLate).toBe(true)
    })
  })

  describe('with irregular cycles', () => {
    const irregular = [
      cycle('1', '2024-01-01', 7),
      cycle('2', '2024-02-05', 7), // 35 days
      cycle('3', '2024-03-06', 7), // 30 days
      cycle('4', '2024-04-12', 7), // 37 days
    ]

    it('averages and reports variability instead of assuming a fixed 28-day cycle', () => {
      const result = calculateCycle(irregular, '2024-04-20')
      expect(result.averageCycleLength).toBe(34)
      expect(result.averagePeriodLength).toBe(7)
      expect(result.cycleLengthVariability).toBeGreaterThan(2)
      // Estimated ovulation moves to fit the longer cycle (~day 21).
      expect(result.estimatedOvulation).toBe('2024-05-02')
    })

    it('does not assume ovulation on the same fixed day for everyone', () => {
      const short = calculateCycle(
        [cycle('1', '2024-01-01'), cycle('2', '2024-01-23'), cycle('3', '2024-02-14')],
        '2024-02-20'
      )
      const long = calculateCycle(irregular, '2024-02-20')
      expect(short.estimatedOvulation).not.toBe(long.estimatedOvulation)
      expect(diffDays(short.estimatedOvulation as string, short.lastPeriodStart as string)).toBeLessThan(
        diffDays(long.estimatedOvulation as string, long.lastPeriodStart as string)
      )
    })
  })

  it('ignores duplicate or invalid start dates and unsorted input', () => {
    const result = calculateCycle(
      [
        cycle('3', '2024-02-26'),
        cycle('bad', 'not-a-date'),
        cycle('dup', '2024-02-26'),
        cycle('1', '2024-01-01'),
        cycle('2', '2024-01-29'),
      ],
      '2024-03-01'
    )
    expect(result.cyclesUsed).toBe(3)
    expect(result.averageCycleLength).toBe(28)
  })
})

describe('calendar marks', () => {
  const cycles = [cycle('1', '2024-04-01', 5), cycle('2', '2024-04-29', 5)]
  const prediction = calculateCycle(cycles, '2024-05-05')

  it('marks logged period days', () => {
    const marks = buildCalendarMarks(cycles, prediction, '2024-04-01', '2024-05-31')
    expect(marks.period.has('2024-04-01')).toBe(true)
    expect(marks.period.has('2024-04-05')).toBe(true)
    expect(marks.period.has('2024-04-06')).toBe(false)
    expect(dayMark(marks, '2024-04-03')).toBe('period')
  })

  it('marks predicted periods, ovulation and the fertile window for future cycles', () => {
    // Next period estimate: 2024-05-27. Ovulation: 14 days before = 2024-05-13.
    expect(prediction.estimatedNextPeriod).toBe('2024-05-27')
    const marks = buildCalendarMarks(cycles, prediction, '2024-05-01', '2024-06-30')
    expect(marks.predicted.has('2024-05-27')).toBe(true)
    expect(marks.predicted.has('2024-05-31')).toBe(true)
    expect(marks.ovulation.has('2024-05-13')).toBe(true)
    expect(marks.fertile.has('2024-05-08')).toBe(true)
    expect(marks.fertile.has('2024-05-14')).toBe(true)
    // Next projected cycle: 2024-06-24.
    expect(marks.predicted.has('2024-06-24')).toBe(true)
    expect(marks.ovulation.has('2024-06-10')).toBe(true)
  })

  it('returns only logged periods (no estimates) when prediction is null', () => {
    const marks = buildCalendarMarks(cycles, null, '2024-04-01', '2024-05-31')
    expect(marks.predicted.size).toBe(0)
    expect(marks.fertile.size).toBe(0)
    expect(marks.ovulation.size).toBe(0)
    expect(marks.period.has('2024-04-29')).toBe(true)
  })

  it('limits marks to the requested range', () => {
    const marks = buildCalendarMarks(cycles, prediction, '2024-03-01', '2024-03-31')
    expect(marks.period.size).toBe(0)
    expect(marks.predicted.size).toBe(0)
    expect(marks.fertile.size).toBe(0)
  })
})
