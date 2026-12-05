import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { store, useAppSelector } from './store'
import { ToastProvider } from './ui/Toast'
import { Header } from './ui/Header'
import { AuthPage } from './pages/AuthPage'
import { CatalogPage } from './pages/CatalogPage'
import { ProductPage } from './pages/ProductPage'
import { CartPage } from './pages/CartPage'
import { OrderPage, OrdersPage } from './pages/OrdersPage'
import './styles.css'

function Private({ children }: { children: ReactNode }) {
  const token = useAppSelector((s) => s.auth.token)
  const location = useLocation()
  return token ? <>{children}</> : <Navigate to="/login" replace state={{ from: location.pathname }} />
}

function Shell({ children }: { children: ReactNode }) {
  return <><Header /><main>{children}</main></>
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route path="/" element={<Shell><CatalogPage /></Shell>} />
            <Route path="/products/:id" element={<Shell><ProductPage /></Shell>} />
            <Route path="/cart" element={<Private><Shell><CartPage /></Shell></Private>} />
            <Route path="/orders" element={<Private><Shell><OrdersPage /></Shell></Private>} />
            <Route path="/orders/:id" element={<Private><Shell><OrderPage /></Shell></Private>} />
            <Route path="*" element={<Shell><div className="wrap empty" data-testid="not-found"><h2>Такой страницы нет</h2><Link className="btn sec" to="/">В каталог</Link></div></Shell>} />
          </Routes>
        </ToastProvider>
      </BrowserRouter>
    </Provider>
  </StrictMode>,
)
