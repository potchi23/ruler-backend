"use client"

import React, { useState } from 'react'

export default function DeleteAccountPage() {
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleDelete = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to delete your account? This action cannot be undone and will delete all your cycle data, logs, and settings.'
    )
    if (!confirmed) return

    setLoading(true)
    setError(null)

    const response = await fetch('/api/account/delete', { method: 'POST' })
    if (!response.ok) {
      const body = await response.json().catch(() => null)
      setError(body?.error ?? 'Could not delete account. Please try again.')
      setLoading(false)
      return
    }

    window.location.href = '/'
  }

  return (
    <div className="min-h-screen p-4">
      <h1 className="text-2xl font-bold mb-4">Delete Account</h1>
      <p className="text-sm text-red-600 mb-6">
        This action will permanently delete your account and all associated data including cycle tracking history, daily logs, symptoms, and preferences. This cannot be undone.
      </p>

      {error && <p className="text-sm text-red-600 mb-4">{error}</p>}

      <button
        type="button"
        onClick={handleDelete}
        disabled={loading}
        className="w-full bg-red-600 text-white py-3 px-4 rounded-md hover:opacity-90 disabled:opacity-50"
      >
        {loading ? 'Deleting...' : 'Delete Account'}
      </button>

      <p className="mt-4 text-sm text-gray-500">
        If you just want to stop using the app, you can simply log out.
      </p>
    </div>
  )
}
