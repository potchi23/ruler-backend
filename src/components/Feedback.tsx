'use client'

export function ErrorCard({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="card card-pink" role="alert">
      <b style={{ fontSize: 13 }}>Something went wrong</b>
      <div className="sm" style={{ marginTop: 2 }}>
        {message}
      </div>
      {onRetry && (
        <button type="button" className="btn-sm ghost" style={{ marginTop: 10 }} onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}

export function LoadingBlock({ lines = 2 }: { lines?: number }) {
  return (
    <div className="card" aria-busy="true" aria-label="Loading">
      {Array.from({ length: lines }).map((_, index) => (
        <div
          key={index}
          className="skeleton"
          style={{
            height: index === 0 ? 16 : 12,
            width: index === 0 ? '45%' : index === 1 ? '70%' : '55%',
            marginBottom: index === lines - 1 ? 0 : 8,
          }}
        />
      ))}
    </div>
  )
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div className="toast" role="status">
      {message}
    </div>
  )
}
