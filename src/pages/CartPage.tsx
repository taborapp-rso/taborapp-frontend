import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../api/client'
import { Order } from '../api/types'
import { useCart } from '../cart'
import { Alert, ErrorAlert, formatPrice } from '../components/ui'

export function CartPage() {
  const cart = useCart()
  const queryClient = useQueryClient()
  const [note, setNote] = useState('')
  const [placed, setPlaced] = useState<Order | null>(null)

  const total = cart.items.reduce((sum, i) => sum + Number(i.priceEur) * i.quantity, 0)

  const submit = useMutation({
    mutationFn: () =>
      api<Order>('/api/orders', {
        method: 'POST',
        // Only ids, sizes and quantities are sent - the server takes prices from the Product Service.
        body: {
          items: cart.items.map((i) => ({ product_id: i.productId, size: i.size, quantity: i.quantity })),
          note: note || null,
        },
      }),
    onSuccess: (order) => {
      setPlaced(order)
      cart.clear()
      setNote('')
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
  })

  if (placed) {
    return (
      <div className="card narrow">
        <h1>Naročilo oddano</h1>
        <Alert kind="success">
          Hvala! Naročilo v vrednosti {formatPrice(placed.total_eur)} je oddano. Ko bo pripravljeno za prevzem,
          boste to videli med svojimi naročili.
        </Alert>
        <Link className="btn" to="/moja-narocila">
          Moja naročila
        </Link>
      </div>
    )
  }

  const unavailable = submit.error instanceof ApiError && submit.error.status === 503

  return (
    <>
      <h1>Košarica</h1>
      {cart.items.length === 0 ? (
        <p className="muted">
          Košarica je prazna. <Link to="/trgovina">Poglejte izdelke.</Link>
        </p>
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Izdelek</th>
                  <th>Velikost</th>
                  <th className="num">Cena</th>
                  <th>Količina</th>
                  <th className="num">Skupaj</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {cart.items.map((item) => (
                  <tr key={`${item.productId}-${item.size}`}>
                    <td>{item.name}</td>
                    <td>{item.size ?? '–'}</td>
                    <td className="num">{formatPrice(item.priceEur)}</td>
                    <td>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={item.quantity}
                        style={{ width: '5rem' }}
                        onChange={(e) => cart.setQuantity(item.productId, item.size, Number(e.target.value) || 1)}
                      />
                    </td>
                    <td className="num">{formatPrice(Number(item.priceEur) * item.quantity)}</td>
                    <td>
                      <button className="btn btn-outline btn-small" onClick={() => cart.remove(item.productId, item.size)}>
                        Odstrani
                      </button>
                    </td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={4}>
                    <strong>Skupaj (informativno)</strong>
                  </td>
                  <td className="num">
                    <strong>{formatPrice(total)}</strong>
                  </td>
                  <td />
                </tr>
              </tbody>
            </table>
          </div>
          <div className="card narrow" style={{ marginTop: '1rem' }}>
            <label>
              Opomba k naročilu
              <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="npr. prevzem na sestanku voda" />
            </label>
            {unavailable ? (
              <Alert kind="error">
                {submit.error?.message}. Vaša košarica je shranjena – ostali deli aplikacije delujejo normalno.
              </Alert>
            ) : (
              <ErrorAlert error={submit.error} />
            )}
            <div className="actions">
              <button className="btn" disabled={submit.isPending} onClick={() => submit.mutate()}>
                {submit.isPending ? 'Oddajam …' : 'Oddaj naročilo'}
              </button>
              <span className="muted">Plačilo ob prevzemu. Končne cene potrdi strežnik.</span>
            </div>
          </div>
        </>
      )}
    </>
  )
}
