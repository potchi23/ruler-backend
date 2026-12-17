const ADJECTIVES = ['Anonymous', 'Quiet', 'Gentle', 'Calm', 'Cozy', 'Bright', 'Soft', 'Little', 'Secret']
const NOUNS: { emoji: string; name: string }[] = [
  { emoji: '🦋', name: 'Butterfly' },
  { emoji: '🌙', name: 'Moon' },
  { emoji: '🌷', name: 'Tulip' },
  { emoji: '🌼', name: 'Meadow' },
  { emoji: '🌸', name: 'Blossom' },
  { emoji: '🕊️', name: 'Dove' },
  { emoji: '🌿', name: 'Fern' },
  { emoji: '⭐', name: 'Star' },
  { emoji: '🐚', name: 'Shell' },
  { emoji: '🍃', name: 'Leaf' },
]

const STORAGE_KEY = 'ruler-chat-alias'

export function generateAlias(rand: () => number = Math.random): string {
  const adjective = ADJECTIVES[Math.floor(rand() * ADJECTIVES.length) % ADJECTIVES.length]
  const noun = NOUNS[Math.floor(rand() * NOUNS.length) % NOUNS.length]
  return `${noun.emoji} ${adjective} ${noun.name}`
}

export function getStoredAlias(): string {
  if (typeof window === 'undefined') return '🦋 Anonymous Butterfly'
  try {
    const existing = window.localStorage.getItem(STORAGE_KEY)
    if (existing) return existing
    const next = generateAlias()
    window.localStorage.setItem(STORAGE_KEY, next)
    return next
  } catch {
    return '🦋 Anonymous Butterfly'
  }
}

export function storeAlias(alias: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, alias)
  } catch {
    // Ignore storage failures (private mode).
  }
}
