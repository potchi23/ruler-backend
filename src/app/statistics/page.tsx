'use client'

import { useEffect, useState } from 'react'
import { useAppData } from '@/components/AppProviders'
import Sheet from '@/components/Sheet'
import { ErrorCard, LoadingBlock, Toast } from '@/components/Feedback'
import { apiFetch, errorMessage } from '@/lib/client/api'
import { downloadExport } from '@/lib/client/download'
import { useToast } from '@/lib/client/useToast'
import { ARTICLES } from '@/lib/content/articles'
import { formatMediumDate } from '@/lib/format'
import type { Statistics } from '@/types'

export default function StatisticsPage() {
  const { cycles } = useAppData()
  const toast = useToast()

  const [stats, setStats] = useState<Statistics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = useState(0)
  const [openArticle, setOpenArticle] = useState<number | null>(null)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    apiFetch<{ statistics: Statistics }>('/api/statistics')
      .then((res) => {
        if (cancelled) return
        setStats(res.statistics)
        setError(null)
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setError(errorMessage(err))
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [cycles, reloadNonce])

  async function handleExportCsv() {
    setExporting(true)
    try {
      await downloadExport('csv')
      toast.show('Download started')
    } catch (err) {
      toast.show(errorMessage(err))
    } finally {
      setExporting(false)
    }
  }

  if (error) {
    return (
      <>
        <p className="title">Your cycle</p>
        <ErrorCard message={error} onRetry={() => setReloadNonce((n) => n + 1)} />
      </>
    )
  }

  const article = openArticle !== null ? ARTICLES[openArticle] : null

  return (
    <>
      <h1 className="title">Your cycle</h1>

      {loading || !stats ? (
        <>
          <LoadingBlock lines={2} />
          <LoadingBlock lines={2} />
          <LoadingBlock lines={2} />
        </>
      ) : (
        <>
          <div className="flex gap-2" style={{ marginBottom: 10 }}>
            <div className="card" style={{ flex: 1, textAlign: 'center', marginBottom: 0 }}>
              <b style={{ fontSize: 22, display: 'block' }}>{stats.average_cycle_length ?? '—'}</b>
              <span className="sm">avg cycle</span>
            </div>
            <div className="card" style={{ flex: 1, textAlign: 'center', marginBottom: 0 }}>
              <b style={{ fontSize: 22, display: 'block' }}>{stats.average_period_length ?? '—'}</b>
              <span className="sm">avg period</span>
            </div>
          </div>

          <div className="card">
            <b>
              {stats.cycle_lengths.length > 0
                ? `Last ${stats.cycle_lengths.length} ${stats.cycle_lengths.length === 1 ? 'cycle' : 'cycles'}`
                : 'Cycle lengths'}
            </b>
            {stats.cycle_length_variability !== null && (
              <div className="sm">Cycle length varies by about ±{stats.cycle_length_variability} days.</div>
            )}
            {stats.cycle_lengths.length === 0 ? (
              <div className="sm" style={{ marginTop: 6 }}>
                Log at least two periods to see your cycle lengths here.
              </div>
            ) : (
              <>
                <div className="bars">
                  {stats.cycle_lengths.map((item, index) => {
                    const maxLength = Math.max(...stats.cycle_lengths.map((c) => c.length), 1)
                    const height = Math.max(12, Math.round((item.length / maxLength) * 100))
                    const isCurrent = index === stats.cycle_lengths.length - 1
                    return (
                      <div
                        className="bar-col"
                        key={item.start_date}
                        title={`${formatMediumDate(item.start_date)}: ${item.length} days`}
                      >
                        <div className="bar-track">
                          <div className={`bar${isCurrent ? ' cur' : ''}`} style={{ height: `${height}%` }} />
                        </div>
                        <span className="bar-label">{item.length}d</span>
                      </div>
                    )
                  })}
                </div>
                <div className="sm" style={{ marginTop: 8 }}>
                  {stats.cycle_lengths.length < 3
                    ? 'Add more cycles for more reliable averages.'
                    : `Based on your last ${stats.cycle_lengths.length} completed cycles.`}
                </div>
              </>
            )}
          </div>

          <div className="card">
            <b>Symptom patterns</b>
            {stats.symptom_patterns.length === 0 ? (
              <div className="sm" style={{ marginTop: 4 }}>
                No symptoms logged yet. Track how you feel in Log to spot patterns.
              </div>
            ) : (
              stats.symptom_patterns.slice(0, 3).map((pattern) => (
                <div className="sm" style={{ marginTop: 4 }} key={pattern.symptom_id}>
                  {pattern.name} logged {pattern.count}×
                  {pattern.average_cycle_day !== null
                    ? ` — usually around cycle day ${Math.round(pattern.average_cycle_day)}`
                    : ''}
                </div>
              ))
            )}
          </div>

          <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <b>Health report</b>
              <div className="sm">Export your daily logs as a CSV for your doctor</div>
            </div>
            <button type="button" className="btn-sm soft" onClick={handleExportCsv} disabled={exporting}>
              {exporting ? 'Exporting…' : 'Export CSV'}
            </button>
          </div>

          <div className="card card-lav">
            <b>Articles for you</b>
            <div style={{ marginTop: 6 }}>
              {ARTICLES.map((item, index) => (
                <button
                  type="button"
                  key={item.id}
                  className="chip"
                  style={{ background: 'var(--card)' }}
                  onClick={() => setOpenArticle(index)}
                >
                  {item.title}
                </button>
              ))}
            </div>
          </div>

          <p style={{ fontSize: 10, color: 'var(--mute)', textAlign: 'center', margin: '10px 0 0' }}>
            Statistics and predictions are estimates from your logs — not medical advice.
          </p>
        </>
      )}

      {article && (
        <Sheet title={article.title} onClose={() => setOpenArticle(null)}>
          {article.paragraphs.map((paragraph, index) => (
            <p key={index} style={{ fontSize: 13, marginBottom: 10 }}>
              {paragraph}
            </p>
          ))}
          <p className="sm">General information only — not medical advice.</p>
        </Sheet>
      )}

      <Toast message={toast.message} />
    </>
  )
}
