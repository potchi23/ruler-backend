'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { apiFetch, errorMessage } from '@/lib/client/api'
import type { Cycle, UserSettings } from '@/types'
import { todayISO, type CyclePrediction } from '@/lib/cycle-calculations'
import TabBar from './TabBar'
import PinLock from './PinLock'
import { hasPin, isUnlocked } from '@/lib/client/pin'

interface AppDataValue {
  cycles: Cycle[]
  prediction: CyclePrediction | null
  settings: UserSettings | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  updateSettings: (patch: Partial<UserSettings>) => Promise<UserSettings>
}

const AppDataContext = createContext<AppDataValue | null>(null)

export function useAppData(): AppDataValue {
  const value = useContext(AppDataContext)
  if (!value) throw new Error('useAppData must be used inside AppProviders')
  return value
}

export default function AppProviders({ children }: { children: ReactNode }) {
  const [cycles, setCycles] = useState<Cycle[]>([])
  const [prediction, setPrediction] = useState<CyclePrediction | null>(null)
  const [settings, setSettings] = useState<UserSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [locked, setLocked] = useState<boolean | null>(null)

  const refresh = useCallback(async () => {
    try {
      const [cyclesRes, predictionRes, settingsRes] = await Promise.all([
        apiFetch<{ data: Cycle[] }>('/api/cycles'),
        apiFetch<{ prediction: CyclePrediction }>(`/api/predictions?date=${todayISO()}`),
        apiFetch<{ data: UserSettings }>('/api/settings'),
      ])
      setCycles(cyclesRes.data ?? [])
      setPrediction(predictionRes.prediction ?? null)
      setSettings(settingsRes.data)
      setError(null)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  useEffect(() => {
    setLocked(hasPin() && !isUnlocked())
  }, [])

  const updateSettings = useCallback(async (patch: Partial<UserSettings>): Promise<UserSettings> => {
    const res = await apiFetch<{ data: UserSettings }>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    })
    setSettings(res.data)
    try {
      const predictionRes = await apiFetch<{ prediction: CyclePrediction }>(
        `/api/predictions?date=${todayISO()}`
      )
      setPrediction(predictionRes.prediction ?? null)
    } catch {
      // Prediction refresh is best-effort; settings were saved.
    }
    return res.data
  }, [])

  const value = useMemo<AppDataValue>(
    () => ({ cycles, prediction, settings, loading, error, refresh, updateSettings }),
    [cycles, prediction, settings, loading, error, refresh, updateSettings]
  )

  return (
    <AppDataContext.Provider value={value}>
      <div className="app-shell">
        {locked === null ? (
          <div aria-busy="true" />
        ) : locked ? (
          <PinLock onUnlock={() => setLocked(false)} />
        ) : (
          <>
            {children}
            <TabBar />
          </>
        )}
      </div>
    </AppDataContext.Provider>
  )
}
