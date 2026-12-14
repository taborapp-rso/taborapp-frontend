import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../../api/client'
import { Order, OrderStatus, Page } from '../../api/types'
import { ErrorAlert, formatDateTime, formatPrice, Loading } from '../../components/ui'
import { ORDER_STATUS_TEXT, OrderItems, OrderStatusBadge } from '../MyOrdersPage'

// Mirrors the transitions enforced by the Order Service (it answers 409 for anything else).
const NEXT: Record<OrderStatus, OrderStatus[]> = {
  NEW: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['READY', 'CANCELLED'],
  READY: ['PICKED_UP'],
  PICKED_UP: [],
  CANCELLED: [],
}

const ACTION_TEXT: Record<OrderStatus, string> = {
  NEW: 'Novo',
  PROCESSING: 'V obdelavo',
  READY: 'Pripravljeno',
  PICKED_UP: 'Prevzeto',
  CANCELLED: 'Prekliči',
}

export function AdminOrdersPage() {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)

  const orders = useQuery({
    queryKey: ['orders', 'admin', status],
    queryFn: () => api<Page<Order>>('/api/orders', { query: { status, limit: 200 } }),
  })
  const change = useMutation({
    mutationFn: ({ id, next }: { id: string; next: OrderStatus }) =>
      api<Order>(`/api/orders/${id}/status`, { method: 'PATCH', body: { status: next } }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['orders'] }),
  })

  return (
    <>
      <h1>Naročila</h1>
      <div className="filters">
        <label>
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Vsi</option>
            {Object.entries(ORDER_STATUS_TEXT).map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
        </label>
      </div>
      {orders.isLoading && <Loading />}
      <ErrorAlert error={orders.error ?? change.error} />
      {orders.data?.items.length === 0 && <p className="muted">Ni naročil.</p>}
      {!!orders.data?.items.length && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Oddano</th>
                <th>Naročnik</th>
                <th>Izdelki</th>
                <th className="num">Skupaj</th>
                <th>Status</th>
                <th>Dejanja</th>
              </tr>
            </thead>
            <tbody>
              {orders.data.items.map((order) => (
                <tr key={order.id}>
                  <td>{formatDateTime(order.created_at)}</td>
                  <td>{order.member_email}</td>
                  <td>
                    <OrderItems order={order} />
                    {order.note && <div className="muted">Opomba: {order.note}</div>}
                    {expanded === order.id && (
                      <div className="muted" style={{ marginTop: '0.4rem' }}>
                        <strong>Zgodovina:</strong>
                        {order.history.map((h) => (
                          <div key={h.changed_at + h.to_status}>
                            {formatDateTime(h.changed_at)}: {h.from_status ? `${ORDER_STATUS_TEXT[h.from_status]} → ` : ''}
                            {ORDER_STATUS_TEXT[h.to_status]}
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="num">{formatPrice(order.total_eur)}</td>
                  <td>
                    <OrderStatusBadge status={order.status} />
                  </td>
                  <td>
                    <div className="actions">
                      {NEXT[order.status].map((next) => (
                        <button
                          key={next}
                          className={`btn btn-small ${next === 'CANCELLED' ? 'btn-danger' : ''}`}
                          disabled={change.isPending}
                          onClick={() => change.mutate({ id: order.id, next })}
                        >
                          {ACTION_TEXT[next]}
                        </button>
                      ))}
                      <button
                        className="btn btn-outline btn-small"
                        onClick={() => setExpanded(expanded === order.id ? null : order.id)}
                      >
                        Zgodovina
                      </button>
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
