import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react'

export interface CartItem {
  productId: string
  name: string
  priceEur: string
  size: string | null
  quantity: number
}

interface CartState {
  items: CartItem[]
  add: (item: CartItem) => void
  setQuantity: (productId: string, size: string | null, quantity: number) => void
  remove: (productId: string, size: string | null) => void
  clear: () => void
}

const STORAGE_KEY = 'taborapp-cart'
const CartContext = createContext<CartState | null>(null)

function load(): CartItem[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as CartItem[]
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(load)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  const value = useMemo<CartState>(() => {
    const same = (i: CartItem, productId: string, size: string | null) => i.productId === productId && i.size === size
    return {
      items,
      add: (item) =>
        setItems((prev) =>
          prev.some((i) => same(i, item.productId, item.size))
            ? prev.map((i) => (same(i, item.productId, item.size) ? { ...i, quantity: i.quantity + item.quantity } : i))
            : [...prev, item],
        ),
      setQuantity: (productId, size, quantity) =>
        setItems((prev) =>
          prev.map((i) => (same(i, productId, size) ? { ...i, quantity: Math.max(1, quantity) } : i)),
        ),
      remove: (productId, size) => setItems((prev) => prev.filter((i) => !same(i, productId, size))),
      clear: () => setItems([]),
    }
  }, [items])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartState {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
