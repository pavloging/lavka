import { Link, NavLink, useNavigate } from 'react-router-dom'
import { api, useCartQuery } from '../api'
import { loggedOut } from '../auth'
import { useAppDispatch, useAppSelector } from '../store'

export function Header() {
  const { token, user } = useAppSelector((s) => s.auth)
  const { data: cart } = useCartQuery(undefined, { skip: !token })
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const count = cart?.items.reduce((n, i) => n + i.qty, 0) ?? 0

  return (
    <header className="hdr">
      <Link to="/" className="logo"><span className="m">Л</span>Лавка</Link>
      <nav className="nav">
        <NavLink to="/" end>Каталог</NavLink>
        {token ? (
          <>
            <NavLink to="/orders">Мои заказы</NavLink>
            <NavLink to="/cart" data-testid="nav-cart">Корзина{count > 0 && <span className="cnt" data-testid="cart-count">{count}</span>}</NavLink>
            <span className="row" style={{ gap: 8 }}>
              <span className="ava">{(user?.name ?? '?').slice(0, 1).toUpperCase()}</span>
              <span data-testid="header-user">{user?.name}</span>
            </span>
            <button
              className="btn ghost sm"
              data-testid="logout"
              onClick={() => {
                dispatch(loggedOut())
                dispatch(api.util.resetApiState())
                navigate('/login')
              }}
            >Выйти</button>
          </>
        ) : (
          <Link to="/login" className="btn sm" data-testid="nav-login">Войти</Link>
        )}
      </nav>
    </header>
  )
}
