import { Link } from 'react-router-dom'
import { EventItem } from '../api/types'
import { addDays, endOfDay, formatTime, sameDay, startOfDay, startOfWeek } from '../dates'

const WEEKDAYS = ['pon', 'tor', 'sre', 'čet', 'pet', 'sob', 'ned']
const MAX_PER_DAY = 3

/** The 6 x 7 grid shown for a month: from the Monday before the 1st, 42 days. */
export function monthGrid(month: Date): { start: Date; end: Date } {
  const start = startOfWeek(new Date(month.getFullYear(), month.getMonth(), 1))
  return { start, end: endOfDay(addDays(start, 41)) }
}

interface Props {
  month: Date
  events: EventItem[]
}

/** Month view: every day lists the events that take place on it (multi-day events on each day). */
export function EventCalendar({ month, events }: Props) {
  const { start } = monthGrid(month)
  const today = new Date()
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i))
  const sorted = [...events].sort((a, b) => a.starts_at.localeCompare(b.starts_at))

  return (
    <div className="calendar" role="grid" aria-label="Koledar dogodkov">
      {WEEKDAYS.map((d) => (
        <div key={d} className="calendar-weekday" role="columnheader">
          {d}
        </div>
      ))}
      {days.map((day) => {
        const dayStart = startOfDay(day)
        const dayEnd = endOfDay(day)
        const onDay = sorted.filter((e) => new Date(e.starts_at) <= dayEnd && new Date(e.ends_at) >= dayStart)
        const outside = day.getMonth() !== month.getMonth()
        const isToday = sameDay(day, today)
        return (
          <div
            key={day.toISOString()}
            role="gridcell"
            className={`calendar-day${outside ? ' outside' : ''}${isToday ? ' today' : ''}`}
          >
            <div className="calendar-date">{day.getDate()}</div>
            {onDay.slice(0, MAX_PER_DAY).map((e) => {
              const startsToday = sameDay(new Date(e.starts_at), day)
              const cls = e.status === 'CANCELLED' ? ' cancelled' : !e.is_public ? ' private' : ''
              return (
                <Link
                  key={e.id}
                  to={`/dogodki/${e.id}`}
                  className={`calendar-event${cls}`}
                  title={`${e.title} · ${e.location}${e.status === 'CANCELLED' ? ' (preklicano)' : ''}`}
                >
                  {startsToday ? <span className="calendar-time">{formatTime(e.starts_at)}</span> : '– '}
                  {e.title}
                </Link>
              )
            })}
            {onDay.length > MAX_PER_DAY && <div className="calendar-more">+{onDay.length - MAX_PER_DAY} več</div>}
          </div>
        )
      })}
    </div>
  )
}
