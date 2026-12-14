import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FormEvent, useState } from 'react'
import { api, download } from '../../api/client'
import { EventItem, Page, Registration } from '../../api/types'
import { Badge, ErrorAlert, formatDateTime, Loading, toLocalInput } from '../../components/ui'

interface EventForm {
  title: string
  description: string
  location: string
  starts_at: string
  ends_at: string
  contact_name: string
  contact_email: string
  capacity: string
  is_public: boolean
}

const EMPTY: EventForm = {
  title: '',
  description: '',
  location: '',
  starts_at: '',
  ends_at: '',
  contact_name: '',
  contact_email: '',
  capacity: '',
  is_public: true,
}

function toForm(e: EventItem): EventForm {
  return {
    title: e.title,
    description: e.description,
    location: e.location,
    starts_at: toLocalInput(e.starts_at),
    ends_at: toLocalInput(e.ends_at),
    contact_name: e.contact_name,
    contact_email: e.contact_email,
    capacity: e.capacity === null ? '' : String(e.capacity),
    is_public: e.is_public,
  }
}

function toBody(form: EventForm) {
  return {
    ...form,
    starts_at: new Date(form.starts_at).toISOString(),
    ends_at: new Date(form.ends_at).toISOString(),
    capacity: form.capacity === '' ? null : Number(form.capacity),
  }
}

function Registrations({ event }: { event: EventItem }) {
  const [error, setError] = useState<unknown>(null)
  const registrations = useQuery({
    queryKey: ['admin', 'events', event.id, 'registrations'],
    queryFn: () => api<Page<Registration>>(`/api/events/${event.id}/registrations`, { query: { limit: 200 } }),
  })
  return (
    <div className="card" style={{ marginTop: '1rem' }}>
      <div className="page-head">
        <h3>Prijavljeni na »{event.title}« ({registrations.data?.total ?? 0})</h3>
        <button
          className="btn btn-outline btn-small"
          onClick={() => download(`/api/events/${event.id}/registrations.csv`, 'prijave.csv').catch(setError)}
        >
          Izvozi CSV
        </button>
      </div>
      {registrations.isLoading && <Loading />}
      <ErrorAlert error={registrations.error ?? error} />
      {registrations.data?.items.length === 0 && <p className="muted">Ni prijav.</p>}
      {!!registrations.data?.items.length && (
        <table>
          <thead>
            <tr>
              <th>Član</th>
              <th>Prijavljen</th>
              <th>Preverjanje</th>
            </tr>
          </thead>
          <tbody>
            {registrations.data.items.map((r) => (
              <tr key={r.id}>
                <td>{r.member_name}</td>
                <td>{formatDateTime(r.created_at)}</td>
                <td>{r.verified ? <Badge tone="green">Preverjeno</Badge> : <Badge tone="yellow">Čaka na preverjanje</Badge>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

export function AdminEventsPage() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<EventForm>(EMPTY)
  const [editing, setEditing] = useState<EventItem | null>(null)
  const [mode, setMode] = useState<'edit' | 'reschedule'>('edit')
  const [showForm, setShowForm] = useState(false)
  const [selected, setSelected] = useState<EventItem | null>(null)

  const events = useQuery({
    queryKey: ['events', 'admin'],
    queryFn: () => api<Page<EventItem>>('/api/events', { query: { limit: 200 } }),
  })
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ['events'] })
  const close = () => {
    setShowForm(false)
    setEditing(null)
    setForm(EMPTY)
  }

  const save = useMutation({
    mutationFn: () => {
      const body = toBody(form)
      if (editing && mode === 'reschedule') {
        return api<EventItem>(`/api/events/${editing.id}/reschedule`, {
          method: 'POST',
          body: { starts_at: body.starts_at, ends_at: body.ends_at },
        })
      }
      return editing
        ? api<EventItem>(`/api/events/${editing.id}`, { method: 'PUT', body })
        : api<EventItem>('/api/events', { method: 'POST', body })
    },
    onSuccess: () => {
      close()
      invalidate()
    },
  })
  const cancel = useMutation({
    mutationFn: (id: string) => api<EventItem>(`/api/events/${id}/cancel`, { method: 'POST' }),
    onSuccess: invalidate,
  })

  function open(event: EventItem | null, nextMode: 'edit' | 'reschedule' = 'edit') {
    save.reset()
    setEditing(event)
    setMode(nextMode)
    setForm(event ? toForm(event) : EMPTY)
    setShowForm(true)
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    save.mutate()
  }

  const set = <K extends keyof EventForm>(key: K, value: EventForm[K]) => setForm((f) => ({ ...f, [key]: value }))
  const rescheduling = editing !== null && mode === 'reschedule'

  return (
    <>
      <div className="page-head">
        <h1>Dogodki</h1>
        <button className="btn" onClick={() => open(null)}>
          Nov dogodek
        </button>
      </div>

      {showForm && (
        <div className="card">
          <h3>{rescheduling ? `Prestavi: ${editing.title}` : editing ? 'Uredi dogodek' : 'Nov dogodek'}</h3>
          <form className="form inline" onSubmit={onSubmit}>
            {!rescheduling && (
              <>
                <label>
                  Naslov
                  <input required value={form.title} onChange={(e) => set('title', e.target.value)} />
                </label>
                <label>
                  Kraj
                  <input required value={form.location} onChange={(e) => set('location', e.target.value)} />
                </label>
              </>
            )}
            <label>
              Začetek
              <input type="datetime-local" required value={form.starts_at} onChange={(e) => set('starts_at', e.target.value)} />
            </label>
            <label>
              Konec
              <input type="datetime-local" required value={form.ends_at} onChange={(e) => set('ends_at', e.target.value)} />
            </label>
            {!rescheduling && (
              <>
                <label>
                  Kontaktna oseba
                  <input required value={form.contact_name} onChange={(e) => set('contact_name', e.target.value)} />
                </label>
                <label>
                  Kontaktna e-pošta
                  <input type="email" required value={form.contact_email} onChange={(e) => set('contact_email', e.target.value)} />
                </label>
                <label>
                  Kapaciteta (prazno = neomejeno)
                  <input type="number" min={1} value={form.capacity} onChange={(e) => set('capacity', e.target.value)} />
                </label>
                <label className="checkbox">
                  <input type="checkbox" checked={form.is_public} onChange={(e) => set('is_public', e.target.checked)} />
                  Javni dogodek
                </label>
                <label className="full">
                  Opis
                  <textarea value={form.description} onChange={(e) => set('description', e.target.value)} />
                </label>
              </>
            )}
            <div className="actions full">
              <button className="btn" disabled={save.isPending}>
                Shrani
              </button>
              <button type="button" className="btn btn-outline" onClick={close}>
                Prekliči urejanje
              </button>
            </div>
          </form>
          <ErrorAlert error={save.error} />
        </div>
      )}

      {events.isLoading && <Loading />}
      <ErrorAlert error={events.error ?? cancel.error} />
      {events.data && (
        <div className="table-wrap" style={{ marginTop: '1rem' }}>
          <table>
            <thead>
              <tr>
                <th>Dogodek</th>
                <th>Termin</th>
                <th>Prijave</th>
                <th>Stanje</th>
                <th>Dejanja</th>
              </tr>
            </thead>
            <tbody>
              {events.data.items.map((e) => (
                <tr key={e.id}>
                  <td>
                    {e.title}
                    <div className="muted">{e.location}</div>
                  </td>
                  <td>{formatDateTime(e.starts_at)}</td>
                  <td>
                    {e.registered_count}
                    {e.capacity !== null ? ` / ${e.capacity}` : ''}
                  </td>
                  <td>
                    {e.status === 'CANCELLED' ? <Badge tone="red">Preklican</Badge> : <Badge tone="green">Načrtovan</Badge>}{' '}
                    {!e.is_public && <Badge tone="gray">Interni</Badge>}
                  </td>
                  <td>
                    <div className="actions">
                      <button className="btn btn-outline btn-small" onClick={() => setSelected(e)}>
                        Prijavljeni
                      </button>
                      <button className="btn btn-outline btn-small" onClick={() => open(e)}>
                        Uredi
                      </button>
                      {e.status !== 'CANCELLED' && (
                        <>
                          <button className="btn btn-outline btn-small" onClick={() => open(e, 'reschedule')}>
                            Prestavi
                          </button>
                          <button
                            className="btn btn-danger btn-small"
                            onClick={() => {
                              if (window.confirm(`Res želite preklicati dogodek »${e.title}«?`)) cancel.mutate(e.id)
                            }}
                          >
                            Prekliči
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selected && <Registrations event={selected} />}
    </>
  )
}
