import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import { EventItem, Page } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { EventCalendar, monthGrid } from '../components/EventCalendar'
import { Alert, Badge, ErrorAlert, formatDateTime, Loading } from '../components/ui'
import { addDays, addMonths, endOfDay, formatDay, fromDateInput, startOfDay, startOfMonth, toDateInput } from '../dates'

export function spotsLabel(event: EventItem): string {
  if (event.capacity === null) return 'Neomejeno mest'
  return event.free_spots === 0 ? 'Ni prostih mest' : `Prosta mesta: ${event.free_spots} od ${event.capacity}`
}

type RangeKey = 'upcoming' | 'week' | 'month' | 'quarter' | 'year' | 'custom' | 'past'

const RANGES: { key: RangeKey; label: string }[] = [
  { key: 'upcoming', label: 'Vsi prihajajoči' },
  { key: 'week', label: 'Naslednji teden' },
  { key: 'month', label: 'Naslednji mesec' },
  { key: 'quarter', label: 'Naslednji 3 meseci' },
  { key: 'year', label: 'Naslednje leto' },
  { key: 'custom', label: 'Po meri' },
  { key: 'past', label: 'Pretekli' },
]

/** Time window of the list. `from` = events that end after it, `to` = events that start before it. */
function rangeFor(key: RangeKey, now: Date, customFrom: Date | null, customTo: Date | null): { from?: Date; to?: Date } {
  switch (key) {
    case 'week':
      return { from: now, to: endOfDay(addDays(now, 7)) }
    case 'month':
      return { from: now, to: endOfDay(addMonths(now, 1)) }
    case 'quarter':
      return { from: now, to: endOfDay(addMonths(now, 3)) }
    case 'year':
      return { from: now, to: endOfDay(addMonths(now, 12)) }
    case 'custom':
      return {
        from: customFrom ? startOfDay(customFrom) : undefined,
        to: customTo ? endOfDay(customTo) : undefined,
      }
    case 'past':
      return { to: now }
    default:
      return { from: now }
  }
}

function EventCard({ event }: { event: EventItem }) {
  return (
    <Link to={`/dogodki/${event.id}`} className="card card-link">
      <h3>{event.title}</h3>
      <p className="muted">
        {formatDateTime(event.starts_at)} · {event.location}
      </p>
      <p>
        {event.status === 'CANCELLED' ? (
          <Badge tone="red">Preklicano</Badge>
        ) : (
          <Badge tone={event.free_spots === 0 ? 'yellow' : 'green'}>{spotsLabel(event)}</Badge>
        )}{' '}
        {!event.is_public && <Badge tone="gray">Samo za člane</Badge>}
      </p>
    </Link>
  )
}

export function EventsPage() {
  const auth = useAuth()
  // View, interval and month live in the URL, so the browser's back button and shared links keep them.
  const [params, setParams] = useSearchParams()
  const view = params.get('pogled') === 'koledar' ? 'calendar' : 'list'
  const range = (RANGES.some((r) => r.key === params.get('obdobje')) ? params.get('obdobje') : 'upcoming') as RangeKey
  // Fixed for the lifetime of the page: a fresh Date on every render would change the query key
  // on every render and refetch forever.
  const [today] = useState(() => new Date())
  const customFrom = fromDateInput(params.get('od')) ?? startOfDay(today)
  const customTo = fromDateInput(params.get('do')) ?? addMonths(startOfDay(today), 1)
  const month = startOfMonth(fromDateInput(params.get('mesec')) ?? today)

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(changes)) {
      if (v === null) next.delete(k)
      else next.set(k, v)
    }
    setParams(next, { replace: true })
  }

  const listRange = rangeFor(range, today, customFrom, customTo)
  const grid = monthGrid(month)
  const query = view === 'calendar' ? { from: grid.start, to: grid.end } : listRange
  const invalidCustom = view === 'list' && range === 'custom' && customFrom > customTo

  const events = useQuery({
    queryKey: ['events', 'list', view, query.from?.toISOString(), query.to?.toISOString(), auth.sub],
    queryFn: () =>
      api<Page<EventItem>>('/api/events', {
        query: { from: query.from?.toISOString(), to: query.to?.toISOString(), limit: 200 },
      }),
    enabled: !invalidCustom,
  })
  // The API sorts by start ascending; past events read better newest first.
  const items = events.data?.items ?? []
  const listItems = range === 'past' ? [...items].reverse() : items

  return (
    <>
      <div className="page-head">
        <h1>Dogodki</h1>
        <div className="segmented" role="tablist" aria-label="Pogled">
          <button role="tab" aria-selected={view === 'list'} className={view === 'list' ? 'active' : ''} onClick={() => update({ pogled: null })}>
            Seznam
          </button>
          <button
            role="tab"
            aria-selected={view === 'calendar'}
            className={view === 'calendar' ? 'active' : ''}
            onClick={() => update({ pogled: 'koledar' })}
          >
            Koledar
          </button>
        </div>
      </div>
      {!auth.isAuthenticated && <p className="muted">Prikazani so javni dogodki. Člani po prijavi vidijo vse.</p>}

      {view === 'list' ? (
        <>
          <div className="chips" role="radiogroup" aria-label="Časovno obdobje">
            {RANGES.map((r) => (
              <button
                key={r.key}
                role="radio"
                aria-checked={range === r.key}
                className={`chip${range === r.key ? ' active' : ''}`}
                onClick={() => update({ obdobje: r.key === 'upcoming' ? null : r.key })}
              >
                {r.label}
              </button>
            ))}
          </div>
          {range === 'custom' && (
            <div className="filters">
              <label>
                Od
                <input type="date" value={toDateInput(customFrom)} onChange={(e) => update({ od: e.target.value || null })} />
              </label>
              <label>
                Do
                <input type="date" value={toDateInput(customTo)} onChange={(e) => update({ do: e.target.value || null })} />
              </label>
            </div>
          )}
          {invalidCustom ? (
            <Alert kind="warning">Začetni datum mora biti pred končnim.</Alert>
          ) : (
            <p className="muted">
              {listRange.from && listRange.to
                ? `Dogodki od ${formatDay(listRange.from)} do ${formatDay(listRange.to)}`
                : listRange.from
                  ? `Dogodki od ${formatDay(listRange.from)} naprej`
                  : 'Dogodki, ki so se že končali'}
              {events.data ? ` · ${events.data.total}` : ''}
            </p>
          )}
        </>
      ) : (
        <div className="calendar-nav">
          <button className="btn btn-outline btn-small" onClick={() => update({ mesec: toDateInput(addMonths(month, -1)) })} aria-label="Prejšnji mesec">
            ←
          </button>
          <h2 className="calendar-title">{month.toLocaleDateString('sl-SI', { month: 'long', year: 'numeric' })}</h2>
          <button className="btn btn-outline btn-small" onClick={() => update({ mesec: toDateInput(addMonths(month, 1)) })} aria-label="Naslednji mesec">
            →
          </button>
          <button className="btn btn-outline btn-small" onClick={() => update({ mesec: null })}>
            Danes
          </button>
        </div>
      )}

      {events.isLoading && <Loading />}
      <ErrorAlert error={events.error} />

      {view === 'calendar' ? (
        events.data && <EventCalendar month={month} events={items} />
      ) : (
        <>
          <div className="grid">
            {listItems.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
          {events.data && listItems.length === 0 && <p className="muted">V tem obdobju ni dogodkov.</p>}
        </>
      )}
    </>
  )
}
