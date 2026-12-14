import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api/client'
import { EventItem, MyRegistration, Page, RegistrationCreated } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { Alert, Badge, ErrorAlert, formatDateTime, Loading } from '../components/ui'
import { spotsLabel } from './EventsPage'

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>()
  const auth = useAuth()
  const queryClient = useQueryClient()
  const [notice, setNotice] = useState<{ kind: 'success' | 'warning'; text: string } | null>(null)

  const event = useQuery({
    queryKey: ['events', 'detail', id, auth.sub],
    queryFn: () => api<EventItem>(`/api/events/${id}`),
  })
  const mine = useQuery({
    queryKey: ['registrations', 'me', auth.sub],
    queryFn: () => api<Page<MyRegistration>>('/api/registrations/me', { query: { limit: 200 } }),
    enabled: auth.isClan,
  })
  const registered = mine.data?.items.some((r) => r.event_id === id) ?? false

  const refreshAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['events'] })
    void queryClient.invalidateQueries({ queryKey: ['registrations'] })
  }

  const register = useMutation({
    mutationFn: () => api<RegistrationCreated>(`/api/events/${id}/registrations`, { method: 'POST' }),
    onSuccess: (result) => {
      setNotice(
        result.degraded
          ? {
              kind: 'warning',
              text:
                'Prijava je sprejeta, vendar članstva trenutno ni bilo mogoče preveriti. ' +
                'Preverili ga bomo naknadno in vas obvestili, če bo s prijavo kaj narobe.',
            }
          : { kind: 'success', text: 'Prijava na dogodek je uspela.' },
      )
      refreshAll()
    },
    onError: () => setNotice(null),
  })
  const unregister = useMutation({
    mutationFn: () => api<void>(`/api/events/${id}/registrations/me`, { method: 'DELETE' }),
    onSuccess: () => {
      setNotice({ kind: 'success', text: 'Odjavljeni ste z dogodka.' })
      refreshAll()
    },
    onError: () => setNotice(null),
  })

  if (event.isLoading) return <Loading />
  if (event.error) return <ErrorAlert error={event.error} />
  const e = event.data!
  const cancelled = e.status === 'CANCELLED'
  const finished = new Date(e.ends_at) < new Date()
  const full = e.free_spots === 0

  return (
    <article className="card">
      <p>
        <Link to="/dogodki">← Vsi dogodki</Link>
      </p>
      <h1>{e.title}</h1>
      <p>
        {cancelled ? <Badge tone="red">Preklicano</Badge> : <Badge tone={full ? 'yellow' : 'green'}>{spotsLabel(e)}</Badge>}{' '}
        {!e.is_public && <Badge tone="gray">Samo za člane</Badge>}
      </p>
      <dl className="details">
        <dt>Začetek</dt>
        <dd>{formatDateTime(e.starts_at)}</dd>
        <dt>Konec</dt>
        <dd>{formatDateTime(e.ends_at)}</dd>
        <dt>Kraj</dt>
        <dd>{e.location}</dd>
        <dt>Kontakt</dt>
        <dd>
          {e.contact_name} (<a href={`mailto:${e.contact_email}`}>{e.contact_email}</a>)
        </dd>
        <dt>Prijavljenih</dt>
        <dd>{e.registered_count}</dd>
      </dl>
      <p className="preline">{e.description}</p>

      {notice && <Alert kind={notice.kind}>{notice.text}</Alert>}
      <ErrorAlert error={register.error ?? unregister.error} />

      {!auth.isAuthenticated && (
        <Alert>
          Za prijavo na dogodek se{' '}
          <button className="link" onClick={() => void auth.login()}>
            prijavite
          </button>
          .
        </Alert>
      )}
      {auth.isAuthenticated && !auth.isClan && !auth.isAdmin && (
        <Alert kind="warning">
          Na dogodke se lahko prijavijo potrjeni člani. Stanje registracije vidite v <Link to="/profil">profilu</Link>.
        </Alert>
      )}
      {auth.isClan &&
        (registered ? (
          <div className="actions">
            <Badge tone="blue">Prijavljeni ste</Badge>
            <button className="btn btn-outline" disabled={unregister.isPending} onClick={() => unregister.mutate()}>
              Odjava z dogodka
            </button>
          </div>
        ) : (
          <button
            className="btn"
            disabled={register.isPending || cancelled || finished || full}
            onClick={() => register.mutate()}
          >
            {register.isPending ? 'Prijavljam …' : 'Prijavi se na dogodek'}
          </button>
        ))}
    </article>
  )
}
