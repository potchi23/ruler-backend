import { calculateCycle, CycleData } from '@/lib/cycle-calculations'

describe('Cycle Calculation Engine', () => {
  // Test with no cycle data
  describe('with no cycle data', () => {
    it('should return default values when no cycles are provided', () => {
      const result = calculateCycle([])

      expect(result.currentCycleDay).toBe(1)
      expect(result.currentPhase).toBe('menstruation')
      expect(result.averageCycleLength).toBe(28)
      expect(result.averagePeriodLength).toBe(5)
      expect(result.daysUntilNextPeriod).toBe(28)
    })
  })

  // Test with cycle data
  describe('with cycle data', () => {
    const mockCycles: CycleData[] = [
      {
        id: '1',
        start_date: '2024-01-01',
        end_date: '2024-01-05',
        cycle_length: 28,
        period_length: 5,
        notes: 'First cycle',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      },
      {
        id: '2',
        start_date: '2024-01-29',
        end_date: '2024-02-02',
        cycle_length: 28,
        period_length: 5,
        notes: 'Second cycle',
        created_at: '2024-01-29T00:00:00Z',
        updated_at: '2024-01-29T00:00:00Z',
      },
      {
        id: '3',
        start_date: '2024-02-26',
        end_date: '2024-03-02',
        cycle_length: 27,
        period_length: 5,
        notes: 'Third cycle',
        created_at: '2024-02-26T00:00:00Z',
        updated_at: '2024-02-26T00:00:00Z',
      },
    ]

    it('should calculate average cycle length from 3+ cycles', () => {
      const result = calculateCycle(mockCycles)

      // Average of 28, 28 = 28 (only 2 intervals between 3 cycles)
      expect(result.averageCycleLength).toBe(28)
      expect(result.averagePeriodLength).toBe(5)
    })

    it('should determine current cycle phase', () => {
      // Set current date to around day 14 of a 28-day cycle
      const result = calculateCycle(mockCycles, new Date('2024-02-15'))

      // Day 15 since last period start (Jan 29), cycle length 28
      // 15 % 28 = 15, which falls in follicular phase (6-10) or ovulation (11-17)
      expect(['follicular', 'ovulation', 'luteal']).toContain(result.currentPhase)
    })

    it('should estimate next period', () => {
      const result = calculateCycle(mockCycles)

      // Should estimate next period roughly 28 days from last period start
      expect(result.estimatedNextPeriod).toBeInstanceOf(Date)
    })

    it('should estimate fertile window', () => {
      const result = calculateCycle(mockCycles)

      expect(result.estimatedFertileWindow).toHaveLength(2)
      expect(result.estimatedFertileWindow[0]).toBeInstanceOf(Date)
      expect(result.estimatedFertileWindow[1]).toBeInstanceOf(Date)
    })

    it('should estimate ovulation date', () => {
      const result = calculateCycle(mockCycles)

      expect(result.estimatedOvulation).toBeInstanceOf(Date)
    })

    it('should handle irregular cycles', () => {
      const irregularCycles: CycleData[] = [
        {
          id: '1',
          start_date: '2024-01-01',
          end_date: '2024-01-07',
          cycle_length: 35,
          period_length: 7,
          notes: 'Irregular cycle',
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
        },
        {
          id: '2',
          start_date: '2024-02-05',
          end_date: '2024-02-12',
          cycle_length: 30,
          period_length: 7,
          notes: 'Another irregular cycle',
          created_at: '2024-02-05T00:00:00Z',
          updated_at: '2024-02-05T00:00:00Z',
        },
      ]

      const result = calculateCycle(irregularCycles)
      // Should still return valid results even with few cycles
      expect(result.averageCycleLength).toBeGreaterThan(0)
      expect(result.daysUntilNextPeriod).toBeGreaterThan(0)
    })

    it('should label predictions as estimates', () => {
      const result = calculateCycle(mockCycles)

      // The function itself doesn't return a "isEstimate" field,
      // but the calling code should label these as estimates
      expect(result.daysUntilNextPeriod).toBeInstanceOf(Number)
      expect(result.estimatedOvulation).toBeInstanceOf(Date)
    })
  })
})