import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import { Order, OrderStatus, Page } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { Badge, ErrorAlert, formatDateTime, formatPrice, Loading } from '../components/ui'

export const ORDER_STATUS_TEXT: Record<OrderStatus, string> = {
  NEW: 'Novo',
  PROCESSING: 'V obdelavi',
  READY: 'Pripravljeno za prevzem',
  PICKED_UP: 'Prevzeto',
  CANCELLED: 'Preklicano',
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const tone = status === 'CANCELLED' ? 'red' : status === 'READY' ? 'green' : status === 'PICKED_UP' ? 'gray' : 'yellow'
  return <Badge tone={tone}>{ORDER_STATUS_TEXT[status]}</Badge>
}

export function OrderItems({ order }: { order: Order }) {
  return (
    <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
      {order.items.map((i) => (
        <li key={i.id}>
          {i.quantity} × {i.product_name}
          {i.size ? ` (${i.size})` : ''} – {formatPrice(i.unit_price_eur)}
        </li>
      ))}
    </ul>
  )
}

export function MyOrdersPage() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  const orders = useQuery({
    queryKey: ['orders', 'me', auth.sub],
    queryFn: () => api<Page<Order>>('/api/orders/me', { query: { limit: 100 } }),
  })
  const cancel = useMutation({
    mutationFn: (id: string) => api<Order>(`/api/orders/${id}/cancel`, { method: 'POST' }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['orders'] }),
  })

  return (
    <>
      <h1>Moja naročila</h1>
      {orders.isLoading && <Loading />}
      <ErrorAlert error={orders.error ?? cancel.error} />
      {orders.data?.items.length === 0 && (
        <p className="muted">
          Nimate še nobenega naročila. <Link to="/trgovina">Obiščite trgovino.</Link>
        </p>
      )}
      {!!orders.data?.items.length && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Oddano</th>
                <th>Izdelki</th>
                <th className="num">Skupaj</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {orders.data.items.map((order) => (
                <tr key={order.id}>
                  <td>{formatDateTime(order.created_at)}</td>
                  <td>
                    <OrderItems order={order} />
                    {order.note && <div className="muted">Opomba: {order.note}</div>}
                  </td>
                  <td className="num">{formatPrice(order.total_eur)}</td>
                  <td>
                    <OrderStatusBadge status={order.status} />
                  </td>
                  <td>
                    {order.status === 'NEW' && (
                      <button
                        className="btn btn-outline btn-small"
                        disabled={cancel.isPending}
                        onClick={() => cancel.mutate(order.id)}
                      >
                        Prekliči
                      </button>
                    )}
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
