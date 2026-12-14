import { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'

export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString('sl-SI', { dateStyle: 'medium', timeStyle: 'short' })
}

export function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('sl-SI', { dateStyle: 'medium' })
}

export function formatPrice(value: string | number): string {
  return Number(value).toLocaleString('sl-SI', { style: 'currency', currency: 'EUR' })
}

/** Value for <input type="datetime-local"> in local time. */
export function toLocalInput(value: string): string {
  const d = new Date(value)
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message
  return 'Prišlo je do nepričakovane napake.'
}

export function Alert({ kind = 'info', children }: { kind?: 'info' | 'error' | 'success' | 'warning'; children: ReactNode }) {
  return (
    <div className={`alert alert-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  )
}

export function ErrorAlert({ error }: { error: unknown }) {
  if (!error) return null
  return <Alert kind="error">{errorMessage(error)}</Alert>
}

export function Loading() {
  return <p className="muted">Nalaganje …</p>
}

export function Badge({ tone, children }: { tone: 'green' | 'gray' | 'red' | 'yellow' | 'blue'; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

/** Renders children only for users with the required role; otherwise explains what is missing. */
export function RequireRole({ role, children }: { role?: 'clan' | 'admin'; children: ReactNode }) {
  const auth = useAuth()
  if (auth.loading) return <Loading />
  if (!auth.isAuthenticated) {
    return (
      <div className="card narrow">
        <h2>Potrebna je prijava</h2>
        <p>Ta stran je na voljo samo prijavljenim uporabnikom.</p>
        <button className="btn" onClick={() => void auth.login()}>
          Prijava
        </button>
      </div>
    )
  }
  if (role === 'admin' && !auth.isAdmin) {
    return <Alert kind="error">Ta stran je na voljo samo administratorjem.</Alert>
  }
  if (role === 'clan' && !auth.isClan) {
    return (
      <Alert kind="warning">
        Ta stran je na voljo potrjenim članom. Izpolnite <Link to="/profil">svoj profil</Link> in počakajte na
        potrditev administratorja.
      </Alert>
    )
  }
  return <>{children}</>
}
