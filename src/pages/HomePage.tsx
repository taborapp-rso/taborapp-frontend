import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import { EventItem, Page } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { ErrorAlert, formatDateTime } from '../components/ui'

export function HomePage() {
  const auth = useAuth()
  const upcoming = useQuery({
    queryKey: ['events', 'home', auth.sub],
    queryFn: () => api<Page<EventItem>>('/api/events', { query: { from: new Date().toISOString(), limit: 3 } }),
  })

  return (
    <>
      <section className="hero">
        <h1>Rod bistre Savinje</h1>
        <p>
          Dobrodošli v TaborApp – na enem mestu najdete prihajajoče dogodke rodu, se nanje prijavite in naročite
          rodove izdelke.
        </p>
        <div className="actions">
          <Link className="btn" to="/dogodki">
            Poglej dogodke
          </Link>
          <Link className="btn btn-outline" to="/trgovina">
            Rodova trgovina
          </Link>
          {!auth.isAuthenticated && !auth.loading && (
            <button className="btn btn-outline" onClick={() => void auth.register()}>
              Postani član
            </button>
          )}
        </div>
      </section>

      <h2>Prihajajoči dogodki</h2>
      <ErrorAlert error={upcoming.error} />
      <div className="grid">
        {upcoming.data?.items.map((event) => (
          <Link key={event.id} to={`/dogodki/${event.id}`} className="card card-link">
            <h3>{event.title}</h3>
            <p className="muted">
              {formatDateTime(event.starts_at)} · {event.location}
            </p>
          </Link>
        ))}
        {upcoming.data?.items.length === 0 && <p className="muted">Trenutno ni napovedanih dogodkov.</p>}
      </div>
    </>
  )
}
