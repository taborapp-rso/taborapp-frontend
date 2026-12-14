import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FormEvent, useState } from 'react'
import { api } from '../../api/client'
import { Category, Page, Product } from '../../api/types'
import { Badge, ErrorAlert, formatPrice, Loading } from '../../components/ui'

interface ProductForm {
  name: string
  description: string
  category_id: string
  price_eur: string
  image_url: string
  sizes: string
  stock: string
  origin: 'ROD' | 'ZTS'
  external_url: string
  is_active: boolean
}

const EMPTY: ProductForm = {
  name: '',
  description: '',
  category_id: '',
  price_eur: '',
  image_url: '',
  sizes: '',
  stock: '0',
  origin: 'ROD',
  external_url: '',
  is_active: true,
}

function toForm(p: Product): ProductForm {
  return {
    name: p.name,
    description: p.description,
    category_id: p.category_id ?? '',
    price_eur: p.price_eur,
    image_url: p.image_url ?? '',
    sizes: p.sizes.join(', '),
    stock: String(p.stock),
    origin: p.origin,
    external_url: p.external_url ?? '',
    is_active: p.is_active,
  }
}

function toBody(form: ProductForm) {
  return {
    name: form.name,
    description: form.description,
    category_id: form.category_id || null,
    price_eur: form.price_eur.replace(',', '.'),
    image_url: form.image_url || null,
    sizes: form.sizes
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    stock: Number(form.stock) || 0,
    origin: form.origin,
    external_url: form.external_url || null,
    is_active: form.is_active,
  }
}

export function AdminProductsPage() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<ProductForm>(EMPTY)
  const [editing, setEditing] = useState<Product | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [newCategory, setNewCategory] = useState('')

  const categories = useQuery({ queryKey: ['categories'], queryFn: () => api<Page<Category>>('/api/categories') })
  const products = useQuery({
    queryKey: ['products', 'admin'],
    queryFn: () => api<Page<Product>>('/api/products', { query: { include_inactive: true, limit: 200 } }),
  })
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ['products'] })
  const close = () => {
    setShowForm(false)
    setEditing(null)
    setForm(EMPTY)
  }

  const save = useMutation({
    mutationFn: () =>
      editing
        ? api<Product>(`/api/products/${editing.id}`, { method: 'PUT', body: toBody(form) })
        : api<Product>('/api/products', { method: 'POST', body: toBody(form) }),
    onSuccess: () => {
      close()
      invalidate()
    },
  })
  const remove = useMutation({
    mutationFn: (id: string) => api<void>(`/api/products/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  })
  const addCategory = useMutation({
    mutationFn: () => api<Category>('/api/categories', { method: 'POST', body: { name: newCategory } }),
    onSuccess: () => {
      setNewCategory('')
      void queryClient.invalidateQueries({ queryKey: ['categories'] })
    },
  })

  function open(product: Product | null) {
    save.reset()
    setEditing(product)
    setForm(product ? toForm(product) : EMPTY)
    setShowForm(true)
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    save.mutate()
  }

  const set = <K extends keyof ProductForm>(key: K, value: ProductForm[K]) => setForm((f) => ({ ...f, [key]: value }))

  return (
    <>
      <div className="page-head">
        <h1>Izdelki</h1>
        <button className="btn" onClick={() => open(null)}>
          Nov izdelek
        </button>
      </div>

      <form
        className="filters"
        onSubmit={(e) => {
          e.preventDefault()
          addCategory.mutate()
        }}
      >
        <label>
          Nova kategorija
          <input required value={newCategory} onChange={(e) => setNewCategory(e.target.value)} />
        </label>
        <button className="btn btn-outline" disabled={addCategory.isPending}>
          Dodaj kategorijo
        </button>
      </form>
      <ErrorAlert error={addCategory.error} />

      {showForm && (
        <div className="card">
          <h3>{editing ? 'Uredi izdelek' : 'Nov izdelek'}</h3>
          <form className="form inline" onSubmit={onSubmit}>
            <label>
              Ime
              <input required value={form.name} onChange={(e) => set('name', e.target.value)} />
            </label>
            <label>
              Kategorija
              <select value={form.category_id} onChange={(e) => set('category_id', e.target.value)}>
                <option value="">Brez</option>
                {categories.data?.items.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Cena (EUR)
              <input required inputMode="decimal" value={form.price_eur} onChange={(e) => set('price_eur', e.target.value)} />
            </label>
            <label>
              Zaloga
              <input type="number" min={0} value={form.stock} onChange={(e) => set('stock', e.target.value)} />
            </label>
            <label>
              Velikosti (ločene z vejico)
              <input value={form.sizes} onChange={(e) => set('sizes', e.target.value)} placeholder="S, M, L" />
            </label>
            <label>
              Izvor
              <select value={form.origin} onChange={(e) => set('origin', e.target.value as 'ROD' | 'ZTS')}>
                <option value="ROD">Rodov izdelek</option>
                <option value="ZTS">Izdelek ZTS (samo povezava)</option>
              </select>
            </label>
            <label>
              Povezava na trgovino ZTS {form.origin === 'ZTS' && '(obvezno)'}
              <input
                type="url"
                required={form.origin === 'ZTS'}
                value={form.external_url}
                onChange={(e) => set('external_url', e.target.value)}
              />
            </label>
            <label>
              URL slike
              <input value={form.image_url} onChange={(e) => set('image_url', e.target.value)} />
            </label>
            <label className="checkbox">
              <input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} />
              Aktiven (viden v katalogu)
            </label>
            <label className="full">
              Opis
              <textarea value={form.description} onChange={(e) => set('description', e.target.value)} />
            </label>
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

      {products.isLoading && <Loading />}
      <ErrorAlert error={products.error ?? remove.error} />
      {products.data && (
        <div className="table-wrap" style={{ marginTop: '1rem' }}>
          <table>
            <thead>
              <tr>
                <th>Izdelek</th>
                <th>Kategorija</th>
                <th className="num">Cena</th>
                <th className="num">Zaloga</th>
                <th>Izvor</th>
                <th>Stanje</th>
                <th>Dejanja</th>
              </tr>
            </thead>
            <tbody>
              {products.data.items.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{p.category_name ?? '–'}</td>
                  <td className="num">{formatPrice(p.price_eur)}</td>
                  <td className="num">{p.origin === 'ZTS' ? '–' : p.stock}</td>
                  <td>{p.origin === 'ZTS' ? <Badge tone="blue">ZTS</Badge> : <Badge tone="green">Rod</Badge>}</td>
                  <td>{p.is_active ? <Badge tone="green">Aktiven</Badge> : <Badge tone="gray">Neaktiven</Badge>}</td>
                  <td>
                    <div className="actions">
                      <button className="btn btn-outline btn-small" onClick={() => open(p)}>
                        Uredi
                      </button>
                      {p.is_active && (
                        <button
                          className="btn btn-danger btn-small"
                          onClick={() => {
                            if (window.confirm(`Odstranim izdelek »${p.name}« iz kataloga?`)) remove.mutate(p.id)
                          }}
                        >
                          Odstrani
                        </button>
                      )}
                    </div>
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
