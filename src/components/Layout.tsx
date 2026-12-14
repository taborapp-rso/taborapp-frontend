import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useCart } from '../cart'

export function Layout() {
  const auth = useAuth()
  const cart = useCart()
  const count = cart.items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <NavLink to="/" className="brand">
            <img className="brand-logo" src="/images/grb.png" alt="" />
            TaborApp
          </NavLink>
          <nav className="nav">
            <NavLink to="/dogodki">Dogodki</NavLink>
            <NavLink to="/trgovina">Trgovina</NavLink>
            {auth.isAuthenticated && <NavLink to="/profil">Moj profil</NavLink>}
            {auth.isClan && (
              <>
                <NavLink to="/moje-prijave">Moje prijave</NavLink>
                <NavLink to="/kosarica">Košarica{count > 0 ? ` (${count})` : ''}</NavLink>
                <NavLink to="/moja-narocila">Moja naročila</NavLink>
              </>
            )}
          </nav>
          <div className="nav-auth">
            {auth.loading ? null : auth.isAuthenticated ? (
              <>
                <span className="muted user-name">{auth.user?.profile.name ?? auth.user?.profile.email}</span>
                <button className="btn btn-outline" onClick={() => void auth.logout()}>
                  Odjava
                </button>
              </>
            ) : (
              <>
                <button className="btn btn-outline" onClick={() => void auth.register()}>
                  Registracija
                </button>
                <button className="btn" onClick={() => void auth.login()}>
                  Prijava
                </button>
              </>
            )}
          </div>
        </div>
        {auth.isAdmin && (
          <div className="adminbar">
            <div className="container nav">
              <strong>Administracija:</strong>
              <NavLink to="/admin/clani">Člani</NavLink>
              <NavLink to="/admin/pricakovani-clani">Pričakovani člani</NavLink>
              <NavLink to="/admin/dogodki">Dogodki</NavLink>
              <NavLink to="/admin/izdelki">Izdelki</NavLink>
              <NavLink to="/admin/narocila">Naročila</NavLink>
            </div>
          </div>
        )}
      </header>
      <main className="container main">
        <Outlet />
      </main>
      <footer className="footer">
        <div className="container muted">Rod bistre Savinje · TaborApp · projekt pri predmetu RSO 2026/27</div>
      </footer>
    </>
  )
}
