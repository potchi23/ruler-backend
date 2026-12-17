export async function downloadExport(format: 'json' | 'csv'): Promise<void> {
  const res = await fetch(`/api/export?format=${format}`)
  if (!res.ok) throw new Error('Export failed. Please try again.')

  const blob = await res.blob()
  const disposition = res.headers.get('content-disposition') ?? ''
  const match = /filename="([^"]+)"/.exec(disposition)
  const filename = match?.[1] ?? (format === 'csv' ? 'ruler-logs.csv' : 'ruler-data.json')

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
