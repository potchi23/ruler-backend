// Client-side app lock. The PIN is stored as a salted SHA-256 hash in this
// browser only. It keeps the UI covered when someone picks up the device; it is
// not server-side authentication and the API itself is not protected by it.

const PIN_KEY = 'ruler-pin'
const UNLOCK_KEY = 'ruler-unlocked'

async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`ruler-pin:${pin}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export function isValidPinFormat(pin: string): boolean {
  return /^\d{4}$/.test(pin)
}

export function hasPin(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return Boolean(window.localStorage.getItem(PIN_KEY))
  } catch {
    return false
  }
}

export function isUnlocked(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.sessionStorage.getItem(UNLOCK_KEY) === '1'
  } catch {
    return false
  }
}

export function markUnlocked(): void {
  try {
    window.sessionStorage.setItem(UNLOCK_KEY, '1')
  } catch {
    // Ignore storage failures.
  }
}

export async function setPin(pin: string): Promise<void> {
  const hash = await hashPin(pin)
  window.localStorage.setItem(PIN_KEY, hash)
  markUnlocked()
}

export async function verifyPin(pin: string): Promise<boolean> {
  try {
    const stored = window.localStorage.getItem(PIN_KEY)
    if (!stored) return false
    return stored === (await hashPin(pin))
  } catch {
    return false
  }
}

export function clearPin(): void {
  try {
    window.localStorage.removeItem(PIN_KEY)
    window.sessionStorage.removeItem(UNLOCK_KEY)
  } catch {
    // Ignore storage failures.
  }
}
