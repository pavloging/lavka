import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { errorOf, useLoginMutation, useRegisterMutation } from '../api'
import { loggedIn } from '../auth'
import { useAppDispatch, useAppSelector } from '../store'

// Экран 1: вход и регистрация (LAV-2).
export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const token = useAppSelector((s) => s.auth.token)
  const [login, loginState] = useLoginMutation()
  const [register, registerState] = useRegisterMutation()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<{ message: string; field?: string } | null>(null)
  const busy = loginState.isLoading || registerState.isLoading

  if (token) return <Navigate to={from} replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      const res = mode === 'login'
        ? await login({ email, password }).unwrap()
        : await register({ email, password, name }).unwrap()
      dispatch(loggedIn(res))
      navigate(from, { replace: true })
    } catch (err) {
      const e = errorOf(err)
      setError({ message: e.message, field: typeof e.details?.field === 'string' ? e.details.field : e.code === 'email_taken' ? 'email' : undefined })
    }
  }

  return (
    <div className="auth">
      <div className="side">
        <Link to="/" className="logo" style={{ color: '#fff' }}><span className="m" style={{ background: '#fff', color: 'var(--plum)' }}>Л</span>Лавка</Link>
        <div>
          <h1>Тысяча товаров, корзина и заказ в пару кликов.</h1>
          <p style={{ opacity: 0.8, maxWidth: 380, marginTop: 14 }}>Учебный магазин командного проекта. Фронт готов, бэкенд пишет ваша команда.</p>
        </div>
        <span className="mono xs" style={{ opacity: 0.7 }}>база 1.0.0</span>
      </div>
      <div className="main">
        <form onSubmit={submit} noValidate>
          <h1 style={{ fontSize: 28, fontWeight: 800 }}>{mode === 'login' ? 'С возвращением' : 'Регистрация'}</h1>
          <p className="muted" style={{ margin: 0 }}>
            {mode === 'login'
              ? <>Нет аккаунта? <Link to="/register" style={{ color: 'var(--plum)', fontWeight: 600 }}>Зарегистрируйся</Link></>
              : <>Уже есть аккаунт? <Link to="/login" style={{ color: 'var(--plum)', fontWeight: 600 }}>Войди</Link></>}
          </p>
          {error && !error.field && <div className="form-err" data-testid="form-error">{error.message}</div>}
          {mode === 'register' && (
            <label>
              <div className="lbl">Имя</div>
              <input className={`input ${error?.field === 'name' ? 'err' : ''}`} data-testid="auth-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              {error?.field === 'name' && <div className="field-err" data-testid="form-error">{error.message}</div>}
            </label>
          )}
          <label>
            <div className="lbl">Почта</div>
            <input className={`input ${error?.field === 'email' ? 'err' : ''}`} data-testid="auth-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            {error?.field === 'email' && <div className="field-err" data-testid="form-error">{error.message}</div>}
          </label>
          <label>
            <div className="lbl">Пароль</div>
            <input className={`input ${error?.field === 'password' ? 'err' : ''}`} data-testid="auth-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
            {error?.field === 'password' && <div className="field-err" data-testid="form-error">{error.message}</div>}
          </label>
          <button className="btn wide" data-testid="auth-submit" disabled={busy}>{busy ? 'Отправляю…' : mode === 'login' ? 'Войти' : 'Создать аккаунт'}</button>
        </form>
      </div>
    </div>
  )
}
