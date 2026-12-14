import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api, download } from '../../api/client'
import { Member, MemberStatus, Page } from '../../api/types'
import { Badge, ErrorAlert, formatDate, Loading } from '../../components/ui'

const STATUS_TEXT: Record<MemberStatus, string> = {
  PENDING: 'V čakanju',
  ACTIVE: 'Potrjen',
  REJECTED: 'Zavrnjen',
  SUSPENDED: 'Onemogočen',
}

export function AdminMembersPage() {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<string>('PENDING')
  const [needsReview, setNeedsReview] = useState(false)
  const [q, setQ] = useState('')
  const [exportError, setExportError] = useState<unknown>(null)

  const members = useQuery({
    queryKey: ['admin', 'members', status, needsReview, q],
    queryFn: () =>
      api<Page<Member>>('/api/members', {
        query: { status, needs_review: needsReview ? true : undefined, q, limit: 200 },
      }),
  })
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ['admin', 'members'] })
  const decide = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'approve' | 'reject' }) =>
      api<Member>(`/api/members/${id}/${action}`, { method: 'POST' }),
    onSuccess: invalidate,
  })
  const review = useMutation({
    mutationFn: ({ id, body }: { id: string; body: { needs_review?: boolean; review_note?: string | null } }) =>
      api<Member>(`/api/members/${id}/review`, { method: 'PATCH', body }),
    onSuccess: invalidate,
  })

  return (
    <>
      <div className="page-head">
        <h1>Člani</h1>
        <button
          className="btn btn-outline"
          onClick={() => download('/api/members/export.csv', 'clani.csv').catch(setExportError)}
        >
          Izvozi CSV
        </button>
      </div>
      <div className="filters">
        <label>
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Vsi</option>
            {Object.entries(STATUS_TEXT).map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
        </label>
        <label>
          Iskanje
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ime, priimek ali e-pošta" />
        </label>
        <label className="checkbox">
          <input type="checkbox" checked={needsReview} onChange={(e) => setNeedsReview(e.target.checked)} />
          Samo označeni za pregled
        </label>
      </div>
      {members.isLoading && <Loading />}
      <ErrorAlert error={members.error ?? decide.error ?? review.error ?? exportError} />
      {members.data && (
        <>
          <p className="muted">Zadetkov: {members.data.total}</p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ime in priimek</th>
                  <th>Kontakt</th>
                  <th>Registriran</th>
                  <th>Status</th>
                  <th>Pregled</th>
                  <th>Dejanja</th>
                </tr>
              </thead>
              <tbody>
                {members.data.items.map((m) => (
                  <tr key={m.id}>
                    <td>
                      {m.first_name} {m.last_name}
                    </td>
                    <td>
                      {m.email}
                      {m.phone && <div className="muted">{m.phone}</div>}
                    </td>
                    <td>{formatDate(m.registered_at)}</td>
                    <td>
                      <Badge tone={m.status === 'ACTIVE' ? 'green' : m.status === 'PENDING' ? 'yellow' : 'red'}>
                        {STATUS_TEXT[m.status]}
                      </Badge>
                    </td>
                    <td>
                      {m.needs_review ? (
                        <Badge tone="yellow">Ni na seznamu pričakovanih</Badge>
                      ) : (
                        <Badge tone="gray">V redu</Badge>
                      )}
                      {m.review_note && <div className="muted">{m.review_note}</div>}
                    </td>
                    <td>
                      <div className="actions">
                        {m.status === 'PENDING' && (
                          <>
                            <button
                              className="btn btn-small"
                              disabled={decide.isPending}
                              onClick={() => decide.mutate({ id: m.id, action: 'approve' })}
                            >
                              Potrdi
                            </button>
                            <button
                              className="btn btn-danger btn-small"
                              disabled={decide.isPending}
                              onClick={() => decide.mutate({ id: m.id, action: 'reject' })}
                            >
                              Zavrni
                            </button>
                          </>
                        )}
                        <button
                          className="btn btn-outline btn-small"
                          onClick={() => review.mutate({ id: m.id, body: { needs_review: !m.needs_review } })}
                        >
                          {m.needs_review ? 'Označi kot pregledano' : 'Označi za pregled'}
                        </button>
                        <button
                          className="btn btn-outline btn-small"
                          onClick={() => {
                            const note = window.prompt('Opomba pregleda:', m.review_note ?? '')
                            if (note !== null) review.mutate({ id: m.id, body: { review_note: note || null } })
                          }}
                        >
                          Opomba
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  )
}
