import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FormEvent, useRef, useState } from 'react'
import { api } from '../../api/client'
import { ExpectedMember, Page } from '../../api/types'
import { Alert, ErrorAlert, Loading } from '../../components/ui'

export function AdminExpectedMembersPage() {
  const queryClient = useQueryClient()
  const fileInput = useRef<HTMLInputElement>(null)
  const [form, setForm] = useState({ first_name: '', last_name: '', note: '' })
  const [importResult, setImportResult] = useState<{ imported: number; skipped: number } | null>(null)

  const expected = useQuery({
    queryKey: ['admin', 'expected'],
    queryFn: () => api<Page<ExpectedMember>>('/api/expected-members', { query: { limit: 200 } }),
  })
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ['admin', 'expected'] })

  const add = useMutation({
    mutationFn: () =>
      api<ExpectedMember>('/api/expected-members', { method: 'POST', body: { ...form, note: form.note || null } }),
    onSuccess: () => {
      setForm({ first_name: '', last_name: '', note: '' })
      invalidate()
    },
  })
  const remove = useMutation({
    mutationFn: (id: string) => api<void>(`/api/expected-members/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  })
  const importCsv = useMutation({
    mutationFn: (file: File) => {
      const formData = new FormData()
      formData.append('file', file)
      return api<{ imported: number; skipped: number }>('/api/expected-members/import', { method: 'POST', formData })
    },
    onSuccess: (result) => {
      setImportResult(result)
      if (fileInput.current) fileInput.current.value = ''
      invalidate()
    },
  })

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    add.mutate()
  }

  return (
    <>
      <h1>Pričakovani člani</h1>
      <p className="muted">
        Ob registraciji se ime in priimek primerjata s tem seznamom (ne glede na velike črke in šumnike). Kdor ni na
        seznamu, je označen za ročni pregled.
      </p>

      <div className="card">
        <h3>Dodaj osebo</h3>
        <form className="form inline" onSubmit={onSubmit}>
          <label>
            Ime
            <input required value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
          </label>
          <label>
            Priimek
            <input required value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
          </label>
          <label>
            Opomba
            <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </label>
          <button className="btn" disabled={add.isPending}>
            Dodaj
          </button>
        </form>
        <h3 style={{ marginTop: '1.2rem' }}>Uvoz iz CSV</h3>
        <p className="muted">
          Glava datoteke: <code>ime;priimek;opomba</code> ali <code>first_name,last_name,note</code>.
        </p>
        <div className="actions">
          <input ref={fileInput} type="file" accept=".csv,text/csv" style={{ width: 'auto' }} />
          <button
            className="btn btn-outline"
            disabled={importCsv.isPending}
            onClick={() => {
              const file = fileInput.current?.files?.[0]
              if (file) importCsv.mutate(file)
            }}
          >
            Uvozi
          </button>
        </div>
        {importResult && (
          <Alert kind="success">
            Uvoženih: {importResult.imported}, preskočenih (že na seznamu ali nepopolnih): {importResult.skipped}.
          </Alert>
        )}
        <ErrorAlert error={add.error ?? importCsv.error ?? remove.error} />
      </div>

      <h2>Seznam ({expected.data?.total ?? 0})</h2>
      {expected.isLoading && <Loading />}
      <ErrorAlert error={expected.error} />
      {!!expected.data?.items.length && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Priimek</th>
                <th>Ime</th>
                <th>Opomba</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {expected.data.items.map((e) => (
                <tr key={e.id}>
                  <td>{e.last_name}</td>
                  <td>{e.first_name}</td>
                  <td>{e.note}</td>
                  <td>
                    <button className="btn btn-outline btn-small" onClick={() => remove.mutate(e.id)}>
                      Odstrani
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
