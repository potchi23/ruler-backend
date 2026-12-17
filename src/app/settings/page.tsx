'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useAppData } from '@/components/AppProviders'
import Sheet from '@/components/Sheet'
import Toggle from '@/components/Toggle'
import { ErrorCard, LoadingBlock, Toast } from '@/components/Feedback'
import { apiFetch, errorMessage } from '@/lib/client/api'
import { downloadExport } from '@/lib/client/download'
import { clearPin, hasPin, isValidPinFormat, setPin, verifyPin } from '@/lib/client/pin'
import { applyTheme, getTheme, type Theme } from '@/lib/client/theme'
import { useToast } from '@/lib/client/useToast'
import { formatMediumDate, formatShortDate } from '@/lib/format'
import type { UserSettings } from '@/types'

type PinSheet = 'set' | 'disable' | null

export default function SettingsPage() {
  const { prediction, settings, loading, error, refresh, updateSettings } = useAppData()
  const toast = useToast()

  const [nameDraft, setNameDraft] = useState('')
  const [nameSaving, setNameSaving] = useState(false)
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [theme, setTheme] = useState<Theme | null>(null)
  const [pinEnabled, setPinEnabled] = useState<boolean | null>(null)
  const [pinSheet, setPinSheet] = useState<PinSheet>(null)
  const [pinValue, setPinValue] = useState('')
  const [pinConfirm, setPinConfirm] = useState('')
  const [pinError, setPinError] = useState<string | null>(null)
  const [pinBusy, setPinBusy] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    setTheme(getTheme())
    setPinEnabled(hasPin())
  }, [])

  useEffect(() => {
    if (settings) setNameDraft(settings.display_name ?? '')
  }, [settings?.display_name]) // eslint-disable-line react-hooks/exhaustive-deps

  async function patch(key: string, value: Partial<UserSettings>) {
    setBusyKey(key)
    try {
      await updateSettings(value)
    } catch (err) {
      toast.show(errorMessage(err))
    } finally {
      setBusyKey(null)
    }
  }

  async function handleSaveName(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!settings) return
    const name = nameDraft.trim()
    if (name.length > 60) {
      toast.show('Name must be 60 characters or fewer.')
      return
    }
    if (name === (settings.display_name ?? '')) return
    setNameSaving(true)
    try {
      await updateSettings({ display_name: name })
      toast.show('Name saved')
    } catch (err) {
      toast.show(errorMessage(err))
    } finally {
      setNameSaving(false)
    }
  }

  function toggleTheme() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    applyTheme(next)
    setTheme(next)
  }

  function onPinToggle(next: boolean) {
    setPinError(null)
    setPinValue('')
    setPinConfirm('')
    setPinSheet(next ? 'set' : 'disable')
  }

  async function submitSetPin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!isValidPinFormat(pinValue)) {
      setPinError('Use exactly 4 digits.')
      return
    }
    if (pinValue !== pinConfirm) {
      setPinError('The two PINs do not match.')
      return
    }
    setPinBusy(true)
    try {
      await setPin(pinValue)
      setPinEnabled(true)
      setPinSheet(null)
      toast.show('PIN lock turned on')
    } catch {
      setPinError('Could not save the PIN in this browser.')
    } finally {
      setPinBusy(false)
    }
  }

  async function submitDisablePin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!isValidPinFormat(pinValue)) {
      setPinError('Use exactly 4 digits.')
      return
    }
    setPinBusy(true)
    const ok = await verifyPin(pinValue)
    setPinBusy(false)
    if (!ok) {
      setPinError('Incorrect PIN.')
      setPinValue('')
      return
    }
    clearPin()
    setPinEnabled(false)
    setPinSheet(null)
    toast.show('PIN lock turned off')
  }

  async function copyPartnerSummary() {
    let text = 'Ruler cycle summary\n'
    if (
      prediction?.hasData &&
      prediction.estimatedNextPeriod &&
      prediction.daysUntilNextPeriod !== null &&
      !settings?.pregnancy_mode
    ) {
      text += `Next period (estimated): ${formatMediumDate(prediction.estimatedNextPeriod)} (in ${prediction.daysUntilNextPeriod} days)\n`
      if (prediction.estimatedFertileWindow) {
        text += `Fertile window (estimated): ${formatShortDate(prediction.estimatedFertileWindow[0])} – ${formatShortDate(prediction.estimatedFertileWindow[1])}\n`
      }
    } else {
      text += 'No cycle predictions available right now.\n'
    }
    text += 'Estimates only — not medical advice.'
    try {
      await navigator.clipboard.writeText(text)
      toast.show('Partner summary copied')
    } catch {
      toast.show('Could not copy — your browser blocked clipboard access.')
    }
  }

  async function handleExportJson() {
    setExporting(true)
    try {
      await downloadExport('json')
      toast.show('Export downloaded')
    } catch (err) {
      toast.show(errorMessage(err))
    } finally {
      setExporting(false)
    }
  }

  async function handleDeleteAll() {
    setDeleting(true)
    try {
      await apiFetch('/api/data', { method: 'DELETE' })
      try {
        window.localStorage.removeItem('ruler-chat-liked')
        Object.keys(window.localStorage)
          .filter((key) => key.startsWith('ruler-pill-'))
          .forEach((key) => window.localStorage.removeItem(key))
      } catch {
        // ignore storage errors
      }
      await refresh()
      setConfirmDelete(false)
      toast.show('All data deleted')
    } catch (err) {
      toast.show(errorMessage(err))
    } finally {
      setDeleting(false)
    }
  }

  if (error) {
    return (
      <>
        <p className="title">Settings</p>
        <ErrorCard message={error} onRetry={refresh} />
      </>
    )
  }

  if (loading || !settings) {
    return (
      <>
        <p className="title">Settings</p>
        <LoadingBlock lines={3} />
        <LoadingBlock lines={4} />
      </>
    )
  }

  return (
    <>
      <h1 className="title">Settings</h1>

      <div className="card">
        <form onSubmit={handleSaveName}>
          <label className="input-label" htmlFor="display-name">
            Display name
          </label>
          <div className="flex gap-2">
            <input
              id="display-name"
              className="input"
              value={nameDraft}
              maxLength={60}
              placeholder="Your name"
              onChange={(e) => setNameDraft(e.target.value)}
            />
            <button
              type="submit"
              className="btn-sm"
              disabled={nameSaving || nameDraft.trim() === (settings.display_name ?? '')}
            >
              {nameSaving ? '…' : 'Save'}
            </button>
          </div>
        </form>
      </div>

      <div className="card" style={{ padding: '2px 12px' }}>
        <div className="set" title="Locks the app in this browser">
          <span>🔒 PIN lock</span>
          <Toggle
            checked={!!pinEnabled}
            onChange={onPinToggle}
            label="PIN lock"
            disabled={pinEnabled === null}
          />
        </div>
        <div className="set">
          <span>🕶 Anonymous mode</span>
          <Toggle
            checked={settings.anonymous_mode}
            onChange={(next) => patch('anonymous_mode', { anonymous_mode: next })}
            label="Anonymous mode"
            disabled={busyKey === 'anonymous_mode'}
          />
        </div>
        <div className="set">
          <span>🔔 Period reminder</span>
          <Toggle
            checked={settings.notifications_enabled}
            onChange={(next) => patch('notifications_enabled', { notifications_enabled: next })}
            label="Period reminder"
            disabled={busyKey === 'notifications_enabled'}
          />
        </div>
        <div className="set">
          <span>💊 Pill reminder</span>
          <Toggle
            checked={settings.pill_reminder}
            onChange={(next) => patch('pill_reminder', { pill_reminder: next })}
            label="Pill reminder"
            disabled={busyKey === 'pill_reminder'}
          />
        </div>
        <div className="set">
          <span>💧 Water reminder</span>
          <Toggle
            checked={settings.water_reminder}
            onChange={(next) => patch('water_reminder', { water_reminder: next })}
            label="Water reminder"
            disabled={busyKey === 'water_reminder'}
          />
        </div>
        <div className="set">
          <span>🤰 Pregnancy mode</span>
          <Toggle
            checked={settings.pregnancy_mode}
            onChange={(next) => patch('pregnancy_mode', { pregnancy_mode: next })}
            label="Pregnancy mode"
            disabled={busyKey === 'pregnancy_mode'}
          />
        </div>
      </div>

      <div className="card" style={{ padding: '2px 12px' }}>
        <div className="set">
          <span>◐ Dark theme</span>
          <Toggle
            checked={theme === 'dark'}
            onChange={toggleTheme}
            label="Dark theme"
            disabled={theme === null}
          />
        </div>
        <button type="button" className="set set-btn" onClick={copyPartnerSummary}>
          <span>👥 Partner sharing</span>
          <span className="sm">Copy summary ›</span>
        </button>
        <button type="button" className="set set-btn" onClick={handleExportJson} disabled={exporting}>
          <span>⬇ Export my data</span>
          <span className="sm">{exporting ? 'Exporting…' : '›'}</span>
        </button>
        <button type="button" className="set set-btn" onClick={() => setConfirmDelete(true)}>
          <span>🗑 Delete my data</span>
          <span className="sm">›</span>
        </button>
      </div>

      <p className="sm" style={{ marginTop: 10 }}>
        Data is stored in your Ruler database. Anyone with access to this app can open it — PIN lock only
        covers this browser.
      </p>

      {pinSheet && (
        <Sheet
          title={pinSheet === 'set' ? 'Set PIN lock' : 'Turn off PIN lock'}
          onClose={() => setPinSheet(null)}
        >
          {pinSheet === 'set' ? (
            <form onSubmit={submitSetPin}>
              <p className="sm" style={{ marginBottom: 10 }}>
                Choose a 4-digit PIN. It is stored as a hash in this browser only and will be asked for
                when the app opens.
              </p>
              <div className="text-center">
                <label className="input-label" htmlFor="pin-new">
                  New PIN
                </label>
                <input
                  id="pin-new"
                  className="pin-input"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={4}
                  value={pinValue}
                  onChange={(e) => {
                    setPinValue(e.target.value.replace(/\D/g, '').slice(0, 4))
                    setPinError(null)
                  }}
                />
                <label className="input-label" htmlFor="pin-confirm" style={{ marginTop: 10 }}>
                  Confirm PIN
                </label>
                <input
                  id="pin-confirm"
                  className="pin-input"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={4}
                  value={pinConfirm}
                  onChange={(e) => {
                    setPinConfirm(e.target.value.replace(/\D/g, '').slice(0, 4))
                    setPinError(null)
                  }}
                />
              </div>
              {pinError && (
                <p className="field-error" role="alert" style={{ textAlign: 'center' }}>
                  {pinError}
                </p>
              )}
              <button type="submit" className="btn" style={{ marginTop: 12 }} disabled={pinBusy}>
                {pinBusy ? 'Saving…' : 'Turn on PIN lock'}
              </button>
            </form>
          ) : (
            <form onSubmit={submitDisablePin}>
              <p className="sm" style={{ marginBottom: 10 }}>
                Enter your current PIN to turn the lock off.
              </p>
              <div className="text-center">
                <input
                  className="pin-input"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={4}
                  aria-label="Current PIN"
                  value={pinValue}
                  onChange={(e) => {
                    setPinValue(e.target.value.replace(/\D/g, '').slice(0, 4))
                    setPinError(null)
                  }}
                />
              </div>
              {pinError && (
                <p className="field-error" role="alert" style={{ textAlign: 'center' }}>
                  {pinError}
                </p>
              )}
              <button type="submit" className="btn btn-danger" style={{ marginTop: 12 }} disabled={pinBusy}>
                {pinBusy ? 'Checking…' : 'Turn off PIN lock'}
              </button>
            </form>
          )}
        </Sheet>
      )}

      {confirmDelete && (
        <Sheet title="Delete my data" onClose={() => setConfirmDelete(false)}>
          <p style={{ fontSize: 13, marginBottom: 10 }}>
            This permanently deletes all periods, daily logs, symptoms and Secret Chat posts, and resets
            your settings. It cannot be undone.
          </p>
          <div className="flex gap-2">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmDelete(false)} disabled={deleting}>
              Cancel
            </button>
            <button type="button" className="btn btn-danger" onClick={handleDeleteAll} disabled={deleting}>
              {deleting ? 'Deleting…' : 'Delete everything'}
            </button>
          </div>
        </Sheet>
      )}

      <Toast message={toast.message} />
    </>
  )
}
