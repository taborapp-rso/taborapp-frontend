import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import { MyRegistration, Page } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { Badge, ErrorAlert, formatDateTime, Loading } from '../components/ui'

export function MyRegistrationsPage() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  const registrations = useQuery({
    queryKey: ['registrations', 'me', auth.sub],
    queryFn: () => api<Page<MyRegistration>>('/api/registrations/me', { query: { limit: 200 } }),
  })
  const unregister = useMutation({
    mutationFn: (eventId: string) => api<void>(`/api/events/${eventId}/registrations/me`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['registrations'] })
      void queryClient.invalidateQueries({ queryKey: ['events'] })
    },
  })

  return (
    <>
      <h1>Moje prijave</h1>
      {registrations.isLoading && <Loading />}
      <ErrorAlert error={registrations.error ?? unregister.error} />
      {registrations.data?.items.length === 0 && (
        <p className="muted">
          Niste prijavljeni na noben dogodek. <Link to="/dogodki">Poglejte dogodke.</Link>
        </p>
      )}
      {!!registrations.data?.items.length && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Dogodek</th>
                <th>Termin</th>
                <th>Kraj</th>
                <th>Stanje</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {registrations.data.items.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Link to={`/dogodki/${r.event.id}`}>{r.event.title}</Link>
                  </td>
                  <td>{formatDateTime(r.event.starts_at)}</td>
                  <td>{r.event.location}</td>
                  <td>
                    {r.event.status === 'CANCELLED' ? (
                      <Badge tone="red">Dogodek preklican</Badge>
                    ) : r.verified ? (
                      <Badge tone="green">Potrjena</Badge>
                    ) : (
                      <Badge tone="yellow">Čaka na preverjanje</Badge>
                    )}
                  </td>
                  <td>
                    <button
                      className="btn btn-outline btn-small"
                      disabled={unregister.isPending}
                      onClick={() => unregister.mutate(r.event.id)}
                    >
                      Odjava
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
