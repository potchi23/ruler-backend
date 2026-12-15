/**
 * Cycle Calculation Engine for Ruler
 * 
 * Calculates menstrual cycle predictions based on historical data.
 * All predictions are estimates and not medical facts.
 */

import { z } from 'zod'

/**
 * Schema for cycle data from the database
 */
interface CycleData {
  id: string
  start_date: string
  end_date: string | null
  cycle_length: number | null
  period_length: number | null
  notes: string | null
  created_at: string
  updated_at: string
}

/**
 * Schema for daily log data
 */
interface DailyLogData {
  id: string
  log_date: string
  flow_intensity: string | null
  pain_level: number | null
  mood: string | null
  energy_level: number | null
  notes: string | null
  created_at: string
  updated_at: string
}

/**
 * Represents a cycle phase
 */
enum CyclePhase {
  Menstruation = 'menstruation',
  Follicular = 'follicular',
  Ovulation = 'ovulation',
  Luteal = 'luteal',
}

/**
 * Represents the result of cycle calculations
 */
interface CycleCalculationResult {
  currentCycleDay: number
  currentPhase: CyclePhase
  estimatedNextPeriod: Date
  estimatedFertileWindow: [Date, Date]
  estimatedOvulation: Date
  averageCycleLength: number
  averagePeriodLength: number
  daysSinceLastPeriod: number
  daysUntilNextPeriod: number
  daysSinceOvulation: number
  daysUntilPeriod: number
}

/**
 * Calculates cycle predictions based on historical cycle data
 * 
 * @param cycles Array of cycle data objects (at least 3 recommended)
 * @param currentDate Optional current date, defaults to today
 * @returns Cycle calculation result
 */
export function calculateCycle(
  cycles: CycleData[],
  currentDate: Date = new Date()
): CycleCalculationResult {
  // Validate input - need at least some cycle data
  if (!cycles || cycles.length === 0) {
    // Return default values when no historical data is available
    const estimatedNextPeriod = new Date(currentDate)
    estimatedNextPeriod.setDate(currentDate.getDate() + 28)
    
    return {
      currentCycleDay: 1,
      currentPhase: CyclePhase.Menstruation,
      estimatedNextPeriod,
      estimatedFertileWindow: [new Date(currentDate), new Date(currentDate)],
      estimatedOvulation: new Date(currentDate),
      averageCycleLength: 28,
      averagePeriodLength: 5,
      daysSinceLastPeriod: 0,
      daysUntilNextPeriod: 28,
      daysSinceOvulation: 0,
      daysUntilPeriod: 28,
    }
  }

  // Calculate average cycle length from at least 3 cycles
  let averageCycleLength = 28
  let averagePeriodLength = 5
  
  // Use at least 3 cycles for more reliable averages, or all available cycles
  const cyclesToUse = cycles.length >= 3 ? cycles : [...cycles]
  
  if (cyclesToUse.length >= 3) {
    const cycleLengths: number[] = []
    const periodLengths: number[] = []
    
    // Calculate cycle lengths from start date to start date of next cycle
    for (let i = 1; i < cyclesToUse.length; i++) {
      const prevCycleStart = new Date(cyclesToUse[i - 1].start_date).getTime()
      const currCycleStart = new Date(cyclesToUse[i].start_date).getTime()
      const cycleDuration = Math.round((currCycleStart - prevCycleStart) / (1000 * 60 * 60 * 24))
      cycleLengths.push(cycleDuration)
      
      // Also collect period lengths if available
      const periodLen = cyclesToUse[i - 1].period_length
      if (periodLen !== null) {
        periodLengths.push(periodLen)
      }
    }
    
    // Calculate averages
    const cycleSum = cycleLengths.reduce((acc, val) => acc + val, 0)
    averageCycleLength = Math.round(cycleSum / cycleLengths.length)
    
    if (periodLengths.length > 0) {
      const periodSum = periodLengths.reduce((acc, val) => acc + val, 0)
      averagePeriodLength = Math.round(periodSum / periodLengths.length)
    }
  } else if (cyclesToUse.length === 2) {
    // With only 2 cycles, use the difference as the cycle length
    const firstStart = new Date(cyclesToUse[0].start_date).getTime()
    const secondStart = new Date(cyclesToUse[1].start_date).getTime()
    const cycleLength = Math.round((secondStart - firstStart) / (1000 * 60 * 60 * 24))
    averageCycleLength = cycleLength
    
    // Use period length from first cycle if available
    if (cyclesToUse[0].period_length !== null) {
      averagePeriodLength = cyclesToUse[0].period_length
    }
  } else {
    // Only 1 cycle - use default values
    if (cyclesToUse[0].period_length !== null) {
      averagePeriodLength = cyclesToUse[0].period_length
    }
  }

  // Determine the most recent cycle start date
  const sortedCycles = [...cyclesToUse].sort(
    (a, b) => new Date(b.start_date).getTime() - new Date(a.start_date).getTime()
  )
  
  const mostRecentCycle = sortedCycles[0]
  const lastPeriodStart = new Date(mostRecentCycle.start_date)
  
  // Calculate days since last period
  const today = currentDate.getTime()
  const lastPeriodMs = lastPeriodStart.getTime()
  const daysSinceLastPeriod = Math.round((today - lastPeriodMs) / (1000 * 60 * 60 * 24))
  
  // Calculate current cycle day (1-indexed, day 1 is first day of menstruation)
  const currentCycleDay = daysSinceLastPeriod % averageCycleLength
  
  // Determine current cycle phase
  let currentPhase: CyclePhase
  if (currentCycleDay <= 5) {
    currentPhase = CyclePhase.Menstruation
  } else if (currentCycleDay <= 10) {
    currentPhase = CyclePhase.Follicular
  } else if (currentCycleDay <= 17) {
    currentPhase = CyclePhase.Ovulation
  } else {
    currentPhase = CyclePhase.Luteal
  }

  // Estimate ovulation date (typically 14 days before next period)
  // or 14 days after the start of the current cycle in a 28-day cycle
  const estimatedOvulation = new Date(lastPeriodStart)
  estimatedOvulation.setDate(estimatedOvulation.getDate() + Math.min(14, averageCycleLength - 1))
  
  // Estimate fertile window (5 days before ovulation to day of ovulation)
  const fertileWindowStart = new Date(estimatedOvulation)
  fertileWindowStart.setDate(fertileWindowStart.getDate() - 5)
  
  const estimatedFertileWindowEnd = new Date(estimatedOvulation)
  estimatedFertileWindowEnd.setDate(estimatedFertileWindowEnd.getDate() + 1)
  
  // Estimate next period (assuming ovulation happens, then luteal phase of ~14 days)
  const estimatedNextPeriod = new Date(estimatedOvulation)
  estimatedNextPeriod.setDate(estimatedNextPeriod.getDate() + 14)
  
  // Calculate days until next period
  const daysUntilNextPeriod = Math.round(
    (estimatedNextPeriod.getTime() - today) / (1000 * 60 * 60 * 24)
  )
  
  // Calculate days since ovulation
  const daysSinceOvulation = Math.round(
    (today - estimatedOvulation.getTime()) / (1000 * 60 * 60 * 24)
  )

  return {
    currentCycleDay,
    currentPhase,
    estimatedNextPeriod,
    estimatedFertileWindow: [fertileWindowStart, estimatedFertileWindowEnd],
    estimatedOvulation,
    averageCycleLength,
    averagePeriodLength,
    daysSinceLastPeriod,
    daysUntilNextPeriod,
    daysSinceOvulation,
    daysUntilPeriod: daysUntilNextPeriod,
  }
}

/**
 * Exports for external use
 */
export type { CycleData, CycleCalculationResult, DailyLogData }

/**
 * Gets the user's cycle history from Supabase
 * 
 * @param userId The Supabase user ID
 * @returns Array of cycle data
 */
export async function getCycleHistory(
  userId: string
): Promise<CycleData[]> {
  // Placeholder - would query Supabase directly
  return []
}

/**
 * Gets the user's daily logs history
 * 
 * @param userId The Supabase user ID
 * @returns Array of daily log data
 */
export async function getDailyLogHistory(
  userId: string
): Promise<DailyLogData[]> {
  // Placeholder - would query Supabase directly
  return []
}