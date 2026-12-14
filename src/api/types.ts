export interface Page<T> {
  items: T[]
  total: number
  limit: number
  offset: number
}

export type MemberStatus = 'PENDING' | 'ACTIVE' | 'REJECTED' | 'SUSPENDED'

export interface Member {
  id: string
  keycloak_sub: string
  first_name: string
  last_name: string
  email: string
  phone: string | null
  birth_date: string | null
  status: MemberStatus
  needs_review: boolean
  review_note: string | null
  registered_at: string
  updated_at: string
}

export interface ExpectedMember {
  id: string
  first_name: string
  last_name: string
  note: string | null
  created_at: string
}

export interface EventItem {
  id: string
  title: string
  description: string
  location: string
  starts_at: string
  ends_at: string
  contact_name: string
  contact_email: string
  capacity: number | null
  is_public: boolean
  status: 'SCHEDULED' | 'CANCELLED'
  registered_count: number
  free_spots: number | null
}

export interface Registration {
  id: string
  event_id: string
  member_sub: string
  member_name: string
  verified: boolean
  created_at: string
  cancelled_at: string | null
}

export interface RegistrationCreated extends Registration {
  degraded: boolean
}

export interface MyRegistration extends Registration {
  event: Pick<EventItem, 'id' | 'title' | 'location' | 'starts_at' | 'ends_at' | 'status'>
}

export interface Category {
  id: string
  name: string
}

export interface Product {
  id: string
  name: string
  description: string
  category_id: string | null
  category_name: string | null
  price_eur: string
  image_url: string | null
  sizes: string[]
  stock: number
  origin: 'ROD' | 'ZTS'
  external_url: string | null
  is_active: boolean
}

export type OrderStatus = 'NEW' | 'PROCESSING' | 'READY' | 'PICKED_UP' | 'CANCELLED'

export interface OrderItem {
  id: string
  product_id: string
  product_name: string
  size: string | null
  quantity: number
  unit_price_eur: string
}

export interface OrderHistoryEntry {
  from_status: OrderStatus | null
  to_status: OrderStatus
  changed_by: string
  changed_at: string
}

export interface Order {
  id: string
  member_sub: string
  member_email: string
  status: OrderStatus
  total_eur: string
  note: string | null
  created_at: string
  updated_at: string
  items: OrderItem[]
  history: OrderHistoryEntry[]
}
