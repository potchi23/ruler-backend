'use client'

import { useRef, useState, type FormEvent } from 'react'
import { isValidPinFormat, markUnlocked, verifyPin } from '@/lib/client/pin'

export default function PinLock({ onUnlock }: { onUnlock: () => void }) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!isValidPinFormat(pin)) {
      setError(true)
      return
    }
    const ok = await verifyPin(pin)
    if (!ok) {
      setError(true)
      setPin('')
      inputRef.current?.focus()
      return
    }
    markUnlocked()
    onUnlock()
  }

  return (
    <div className="lock-screen" role="dialog" aria-modal="true" aria-label="Ruler is locked">
      <div style={{ fontSize: 34 }} aria-hidden="true">
        🌸
      </div>
      <h1 className="title" style={{ marginTop: 8 }}>
        Ruler is locked
      </h1>
      <p className="sm" style={{ marginBottom: 16 }}>
        Enter your 4-digit PIN to continue
      </p>
      <form onSubmit={handleSubmit} className="flex flex-col items-center gap-3">
        <input
          ref={inputRef}
          className="pin-input"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          aria-label="4-digit PIN"
          value={pin}
          onChange={(e) => {
            setPin(e.target.value.replace(/\D/g, '').slice(0, 4))
            setError(false)
          }}
          autoFocus
        />
        {error && (
          <p className="field-error" role="alert">
            Incorrect PIN. Try again.
          </p>
        )}
        <button type="submit" className="btn" style={{ width: 190 }} disabled={pin.length !== 4}>
          Unlock
        </button>
      </form>
    </div>
  )
}
