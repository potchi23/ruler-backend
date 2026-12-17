'use client'

import Link from 'next/link'
import { addDays } from '@/lib/cycle-calculations'
import { dayMark, type CalendarMarks } from '@/lib/cycle-calculations/calendar'
import { WEEKDAY_INITIALS } from '@/lib/format'

export default function WeekStrip({
  weekStart,
  today,
  marks,
}: {
  weekStart: string
  today: string
  marks: CalendarMarks
}) {
  return (
    <div className="week">
      {WEEKDAY_INITIALS.map((initial, index) => {
        const iso = addDays(weekStart, index)
        const mark = dayMark(marks, iso)
        const classes = [
          'd',
          mark === 'period' ? 'p' : '',
          mark === 'predicted' ? 'pp' : '',
          mark === 'ovulation' ? 'o' : '',
          mark === 'fertile' ? 'f' : '',
          iso === today ? 'now' : '',
        ]
          .filter(Boolean)
          .join(' ')
        return (
          <Link
            key={iso}
            href={`/daily-tracking?date=${iso}`}
            className={classes}
            aria-label={`${initial}, ${iso}${iso === today ? ', today' : ''}`}
          >
            <span>{initial}</span>
            <i>{Number(iso.slice(8, 10))}</i>
          </Link>
        )
      })}
    </div>
  )
}
