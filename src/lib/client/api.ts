export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const headers: HeadersInit = init?.body
    ? { 'Content-Type': 'application/json', ...(init.headers ?? {}) }
    : init?.headers ?? {}

  let res: Response
  try {
    res = await fetch(url, { cache: 'no-store', ...init, headers })
  } catch {
    throw new Error('Network error. Check your connection and try again.')
  }

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: unknown } | null
    const message =
      typeof body?.error === 'string' ? body.error : 'Something went wrong. Please try again.'
    throw new Error(message)
  }

  return res.json() as Promise<T>
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}
