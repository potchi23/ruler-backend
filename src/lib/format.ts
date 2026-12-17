// Formatting helpers for calendar dates (YYYY-MM-DD). Dates are formatted in
// UTC so a calendar date never shifts to another day because of a timezone.

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

export const WEEKDAY_INITIALS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

function utcDate(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`)
}

/** "Tuesday, 15 December" */
export function formatLongDate(iso: string): string {
  const date = utcDate(iso)
  const weekday = date.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' })
  const month = date.toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' })
  return `${weekday}, ${date.getUTCDate()} ${month}`
}

/** "15 Dec" */
export function formatShortDate(iso: string): string {
  const date = utcDate(iso)
  const month = date.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })
  return `${date.getUTCDate()} ${month}`
}

/** "15 Dec 2026" */
export function formatMediumDate(iso: string): string {
  const date = utcDate(iso)
  const month = date.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })
  return `${date.getUTCDate()} ${month} ${date.getUTCFullYear()}`
}

/** "9 – 13 Dec 2026" (or a single day when start === end) */
export function formatDateRange(startIso: string, endIso: string): string {
  const start = utcDate(startIso)
  const end = utcDate(endIso)
  const month = (d: Date) => d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })
  if (startIso === endIso) return formatMediumDate(startIso)
  if (start.getUTCFullYear() === end.getUTCFullYear()) {
    if (start.getUTCMonth() === end.getUTCMonth()) {
      return `${start.getUTCDate()} – ${end.getUTCDate()} ${month(end)} ${end.getUTCFullYear()}`
    }
    return `${start.getUTCDate()} ${month(start)} – ${end.getUTCDate()} ${month(end)} ${end.getUTCFullYear()}`
  }
  return `${formatMediumDate(startIso)} – ${formatMediumDate(endIso)}`
}

/** "December 2026" */
export function formatMonthYear(year: number, monthIndex: number): string {
  return `${MONTH_NAMES[monthIndex]} ${year}`
}

/** Number of blank cells before day 1 when weeks start on Monday. */
export function monthStartOffset(year: number, monthIndex: number): number {
  const weekday = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay() // 0 = Sunday
  return (weekday + 6) % 7
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()
}

/** "15 Dec" from a timestamp such as created_at. */
export function formatTimestampShort(timestamp: string): string {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}
