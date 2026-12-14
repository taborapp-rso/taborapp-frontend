import { ReactNode } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Alert, Loading, RequireRole } from './components/ui'
import { AdminEventsPage } from './pages/admin/AdminEventsPage'
import { AdminExpectedMembersPage } from './pages/admin/AdminExpectedMembersPage'
import { AdminMembersPage } from './pages/admin/AdminMembersPage'
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage'
import { AdminProductsPage } from './pages/admin/AdminProductsPage'
import { CartPage } from './pages/CartPage'
import { EventDetailPage } from './pages/EventDetailPage'
import { EventsPage } from './pages/EventsPage'
import { HomePage } from './pages/HomePage'
import { MyOrdersPage } from './pages/MyOrdersPage'
import { MyRegistrationsPage } from './pages/MyRegistrationsPage'
import { ProfilePage } from './pages/ProfilePage'
import { ShopPage } from './pages/ShopPage'

const clan = (page: ReactNode) => <RequireRole role="clan">{page}</RequireRole>
const admin = (page: ReactNode) => <RequireRole role="admin">{page}</RequireRole>

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* public */}
        <Route path="/" element={<HomePage />} />
        <Route path="/callback" element={<Loading />} />
        <Route path="/dogodki" element={<EventsPage />} />
        <Route path="/dogodki/:id" element={<EventDetailPage />} />
        <Route path="/trgovina" element={<ShopPage />} />
        {/* signed-in user / member */}
        <Route path="/profil" element={<RequireRole><ProfilePage /></RequireRole>} />
        <Route path="/moje-prijave" element={clan(<MyRegistrationsPage />)} />
        <Route path="/kosarica" element={clan(<CartPage />)} />
        <Route path="/moja-narocila" element={clan(<MyOrdersPage />)} />
        {/* administrator */}
        <Route path="/admin/clani" element={admin(<AdminMembersPage />)} />
        <Route path="/admin/pricakovani-clani" element={admin(<AdminExpectedMembersPage />)} />
        <Route path="/admin/dogodki" element={admin(<AdminEventsPage />)} />
        <Route path="/admin/izdelki" element={admin(<AdminProductsPage />)} />
        <Route path="/admin/narocila" element={admin(<AdminOrdersPage />)} />
        <Route path="*" element={<Alert kind="warning">Stran ne obstaja.</Alert>} />
      </Route>
    </Routes>
  )
}
