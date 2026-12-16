"use client"

import { useEffect, useState } from 'react'

type Prediction = {
  currentCycleDay: number
  currentPhase: string
  estimatedNextPeriod: string
  estimatedOvulation: string
  estimatedFertileWindow: [string, string]
  averageCycleLength: number
  averagePeriodLength: number
  daysUntilNextPeriod: number
}

const PHASE_LABELS: Record<string, string> = {
  menstruation: 'Menstruation',
  follicular: 'Follicular',
  ovulation: 'Ovulation window',
  luteal: 'Luteal',
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function DashboardPage() {
  const [prediction, setPrediction] = useState<Prediction | null>(null)
  const [cycleCount, setCycleCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const [predictionRes, cyclesRes] = await Promise.all([
          fetch('/api/predictions'),
          fetch('/api/cycles'),
        ])
        if (!predictionRes.ok || !cyclesRes.ok) {
          throw new Error('Could not load your cycle data.')
        }
        const predictionBody = await predictionRes.json()
        const cyclesBody = await cyclesRes.json()
        setPrediction(predictionBody.prediction)
        setCycleCount(cyclesBody.data?.length ?? 0)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong.')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  return (
    <div className="min-h-screen p-4 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Dashboard</h1>

      {loading && <p className="text-sm text-gray-500">Loading…</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {!loading && !error && cycleCount === 0 && (
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-gray-600">
            No period history yet. Predictions appear once cycles are recorded through the cycles API.
          </p>
        </div>
      )}

      {!loading && !error && prediction && cycleCount > 0 && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Next period (estimated)</p>
            <p className="text-3xl font-semibold">{formatDate(prediction.estimatedNextPeriod)}</p>
            <p className="text-sm text-gray-600 mt-1">
              In about {Math.max(prediction.daysUntilNextPeriod, 0)} days
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <p className="text-sm text-gray-500">Cycle day</p>
              <p className="text-2xl font-semibold">{prediction.currentCycleDay}</p>
            </div>
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <p className="text-sm text-gray-500">Phase (estimated)</p>
              <p className="text-2xl font-semibold">{PHASE_LABELS[prediction.currentPhase] ?? prediction.currentPhase}</p>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Fertile window (estimated)</p>
            <p className="font-medium">
              {formatDate(prediction.estimatedFertileWindow[0])} – {formatDate(prediction.estimatedFertileWindow[1])}
            </p>
            <p className="text-sm text-gray-500 mt-3">Ovulation (estimated): {formatDate(prediction.estimatedOvulation)}</p>
          </div>

          <p className="text-xs text-gray-500">
            All dates are estimates based on your logged history, not medical facts. This is not a method of
            contraception or pregnancy prevention.
          </p>
        </div>
      )}
    </div>
  )
}
