import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import { Category, Page, Product } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { useCart } from '../cart'
import { Alert, Badge, ErrorAlert, formatPrice, Loading } from '../components/ui'

function ProductCard({ product }: { product: Product }) {
  const auth = useAuth()
  const cart = useCart()
  const [size, setSize] = useState(product.sizes[0] ?? '')
  const [added, setAdded] = useState(false)
  const soldOut = product.stock <= 0

  return (
    <div className="card">
      {product.image_url && <img className="product-image" src={product.image_url} alt={product.name} />}
      <h3>{product.name}</h3>
      <p className="muted">{product.category_name ?? 'Brez kategorije'}</p>
      <p>{product.description}</p>
      <p>
        <strong>{formatPrice(product.price_eur)}</strong>{' '}
        {product.origin === 'ZTS' ? (
          <Badge tone="blue">Izdelek ZTS</Badge>
        ) : soldOut ? (
          <Badge tone="red">Ni na zalogi</Badge>
        ) : (
          <Badge tone="green">Na zalogi: {product.stock}</Badge>
        )}
      </p>
      {product.origin === 'ZTS' ? (
        // ZTS products are never ordered here - the purchase is completed in the official shop.
        <a className="btn btn-outline" href={product.external_url ?? '#'} target="_blank" rel="noopener noreferrer">
          Kupi v trgovini ZTS ↗
        </a>
      ) : auth.isClan ? (
        <div className="actions">
          {product.sizes.length > 0 && (
            <select value={size} onChange={(e) => setSize(e.target.value)} aria-label="Velikost" style={{ width: 'auto' }}>
              {product.sizes.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
          <button
            className="btn"
            disabled={soldOut}
            onClick={() => {
              cart.add({
                productId: product.id,
                name: product.name,
                priceEur: product.price_eur,
                size: size || null,
                quantity: 1,
              })
              setAdded(true)
            }}
          >
            V košarico
          </button>
          {added && (
            <Link to="/kosarica" className="muted">
              Dodano ✓
            </Link>
          )}
        </div>
      ) : (
        <p className="muted">Naročajo lahko potrjeni člani.</p>
      )}
    </div>
  )
}

export function ShopPage() {
  const [category, setCategory] = useState('')
  const [origin, setOrigin] = useState('')
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: () => api<Page<Category>>('/api/categories'),
  })
  const products = useQuery({
    queryKey: ['products', category, origin],
    queryFn: () => api<Page<Product>>('/api/products', { query: { category, origin, limit: 200 } }),
  })

  return (
    <>
      <h1>Trgovina</h1>
      <Alert>
        Rodove izdelke naročite tukaj in jih prevzamete na sestanku. Izdelke Zveze tabornikov Slovenije (ZTS)
        kupite v uradni trgovini ZTS.
      </Alert>
      <div className="filters">
        <label>
          Kategorija
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Vse</option>
            {categories.data?.items.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Izvor
          <select value={origin} onChange={(e) => setOrigin(e.target.value)}>
            <option value="">Vsi</option>
            <option value="ROD">Rodovi izdelki</option>
            <option value="ZTS">Izdelki ZTS</option>
          </select>
        </label>
      </div>
      {products.isLoading && <Loading />}
      <ErrorAlert error={products.error} />
      <div className="grid">
        {products.data?.items.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
      {products.data?.items.length === 0 && <p className="muted">Ni izdelkov.</p>}
    </>
  )
}
