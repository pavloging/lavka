import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { errorOf, rub, useLazyOrdersQuery, useOrderQuery, type Order } from '../api'

const fmt = (iso: string) => new Date(iso).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
const STATUS: Record<string, [string, string]> = { created: ['создан', 'c-plum'] }

function Status({ s }: { s: string }) {
  const [label, cls] = STATUS[s] ?? [s, 'c-sand']
  return <span className={`chip ${cls}`} data-testid="order-status">{label}</span>
}

// Экран 9: мои заказы (LAV-5). Список по курсору, кнопка «Показать ещё».
export function OrdersPage() {
  const [fetchPage, { isFetching }] = useLazyOrdersQuery()
  const [items, setItems] = useState<Order[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function load(c: string | null) {
    try {
      const page = await fetchPage({ cursor: c }).unwrap()
      setItems((xs) => (c ? [...xs, ...page.items] : page.items))
      setCursor(page.next_cursor)
    } catch (e) {
      setError(errorOf(e).message)
    } finally {
      setLoaded(true)
    }
  }
  useEffect(() => { void load(null) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <div className="wrap empty"><h2>Заказы не загрузились</h2><p>{error}</p></div>
  if (!loaded) return <div className="wrap"><div className="skel" style={{ height: 200 }} /></div>
  if (items.length === 0) return <div className="wrap empty" data-testid="orders-empty"><h2>Заказов пока нет</h2><Link className="btn" to="/">В каталог</Link></div>

  return (
    <div className="wrap" style={{ maxWidth: 860 }}>
      <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 12 }}>Мои заказы</h1>
      <div className="card" data-testid="orders-list">
        {items.map((o) => (
          <Link key={o.id} to={`/orders/${o.id}`} className="table-row" style={{ gridTemplateColumns: '110px 1fr auto auto' }} data-testid="order-row" data-id={o.id}>
            <span className="mono">№{o.id}</span>
            <span className="muted sm">{o.items.map((i) => i.title).join(', ')}</span>
            <Status s={o.status} />
            <span className="price" style={{ fontSize: 15 }}>{rub(o.total)}</span>
          </Link>
        ))}
      </div>
      {cursor && <div style={{ textAlign: 'center', marginTop: 16 }}><button className="btn sec" disabled={isFetching} onClick={() => load(cursor)}>Показать ещё</button></div>}
    </div>
  )
}

export function OrderPage() {
  const id = Number(useParams().id)
  const { data: o, error, isLoading } = useOrderQuery(id)
  if (isLoading) return <div className="wrap"><div className="skel" style={{ height: 240 }} /></div>
  if (error || !o) {
    const e = errorOf(error)
    return (
      <div className="wrap empty" data-testid="not-found">
        <h2>{e.code === 'not_found' ? 'Заказ не найден' : 'Заказ не загрузился'}</h2>
        <p>{e.code === 'not_found' ? 'Его нет или он не твой.' : e.message}</p>
        <Link className="btn sec" to="/orders">К моим заказам</Link>
      </div>
    )
  }
  return (
    <div className="wrap" style={{ maxWidth: 760 }} data-testid="order-page" data-id={o.id}>
      <div className="sm faint" style={{ marginBottom: 10 }}><Link to="/orders">Мои заказы</Link> · №{o.id}</div>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800 }}>Заказ <span className="mono" data-testid="order-id">№{o.id}</span></h1>
        <Status s={o.status} />
      </div>
      <div className="card">
        {o.items.map((i) => (
          <div key={i.product_id} className="table-row" style={{ gridTemplateColumns: '1fr auto auto' }} data-testid="order-item" data-id={i.product_id} data-qty={i.qty}>
            <Link to={`/products/${i.product_id}`} style={{ fontWeight: 600 }}>{i.title}</Link>
            <span className="muted">{i.qty} × {rub(i.price)}</span>
            <span className="price" style={{ fontSize: 15 }}>{rub(i.price * i.qty)}</span>
          </div>
        ))}
      </div>
      <div className="row" style={{ justifyContent: 'space-between', marginTop: 16 }}>
        <span className="muted sm">Оформлен {fmt(o.created_at)}</span>
        <span className="price" style={{ fontSize: 22 }} data-testid="order-total">{rub(o.total)}</span>
      </div>
    </div>
  )
}
