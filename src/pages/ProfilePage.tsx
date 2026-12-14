import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FormEvent, useEffect, useRef, useState } from 'react'
import { api, ApiError } from '../api/client'
import { Member } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { Alert, Badge, ErrorAlert, formatDateTime, Loading } from '../components/ui'

const STATUS_TEXT: Record<Member['status'], string> = {
  PENDING: 'V čakanju',
  ACTIVE: 'Potrjen član',
  REJECTED: 'Zavrnjeno',
  SUSPENDED: 'Začasno onemogočen',
}

interface FormState {
  first_name: string
  last_name: string
  phone: string
  birth_date: string
}

export function ProfilePage() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  const [saved, setSaved] = useState(false)
  const [form, setForm] = useState<FormState>({
    first_name: auth.user?.profile.given_name ?? '',
    last_name: auth.user?.profile.family_name ?? '',
    phone: '',
    birth_date: '',
  })

  const profile = useQuery({
    queryKey: ['members', 'me', auth.sub],
    queryFn: async () => {
      try {
        return await api<Member>('/api/members/me')
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null // first visit: no profile yet
        throw error
      }
    },
    // While waiting for approval, poll so the page updates when the admin approves.
    refetchInterval: (query) => (query.state.data?.status === 'PENDING' ? 15_000 : false),
  })
  const member = profile.data

  useEffect(() => {
    if (member) {
      setForm({
        first_name: member.first_name,
        last_name: member.last_name,
        phone: member.phone ?? '',
        birth_date: member.birth_date ?? '',
      })
    }
  }, [member])

  // After approval the `clan` role appears only in a NEW token - fetch one right away.
  const refreshed = useRef(false)
  useEffect(() => {
    if (member?.status === 'ACTIVE' && !auth.isClan && !refreshed.current) {
      refreshed.current = true
      void auth.refresh().catch(() => undefined)
    }
  }, [member?.status, auth])

  const save = useMutation({
    mutationFn: () => {
      const body = {
        first_name: form.first_name,
        last_name: form.last_name,
        phone: form.phone || null,
        birth_date: form.birth_date || null,
      }
      return api<Member>('/api/members/me', { method: member ? 'PATCH' : 'POST', body })
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['members', 'me', auth.sub], data)
      setSaved(true)
    },
  })

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setSaved(false)
    save.mutate()
  }

  if (profile.isLoading) return <Loading />
  if (profile.error) return <ErrorAlert error={profile.error} />

  return (
    <div className="card narrow">
      <h1>Moj profil</h1>
      {!member && (
        <Alert>
          Dobrodošli! Za dokončanje registracije izpolnite spodnje podatke. Registracijo bo nato potrdil
          administrator rodu.
        </Alert>
      )}
      {member?.status === 'PENDING' && (
        <Alert kind="warning">
          Vaša registracija čaka na potrditev administratorja. Do potrditve se še ne morete prijavljati na dogodke
          in oddajati naročil.
        </Alert>
      )}
      {member?.status === 'REJECTED' && (
        <Alert kind="error">Vaša registracija je bila zavrnjena. Za več informacij se obrnite na vodstvo rodu.</Alert>
      )}
      {member?.status === 'ACTIVE' && !auth.isClan && (
        <Alert>
          Vaše članstvo je potrjeno. Če članske strani še niso vidne, se odjavite in ponovno prijavite.
        </Alert>
      )}
      {member && (
        <p>
          Status:{' '}
          <Badge tone={member.status === 'ACTIVE' ? 'green' : member.status === 'PENDING' ? 'yellow' : 'red'}>
            {STATUS_TEXT[member.status]}
          </Badge>{' '}
          <span className="muted">· registriran {formatDateTime(member.registered_at)}</span>
        </p>
      )}

      <form onSubmit={onSubmit} className="form">
        <label>
          Ime
          <input required value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
        </label>
        <label>
          Priimek
          <input required value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
        </label>
        <label>
          E-pošta
          <input disabled value={member?.email ?? auth.user?.profile.email ?? ''} />
        </label>
        <label>
          Telefon
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </label>
        <label>
          Datum rojstva
          <input type="date" value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} />
        </label>
        <ErrorAlert error={save.error} />
        {saved && <Alert kind="success">Podatki so shranjeni.</Alert>}
        <button className="btn" disabled={save.isPending}>
          {member ? 'Shrani spremembe' : 'Oddaj registracijo'}
        </button>
      </form>
    </div>
  )
}
