import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { errorOf, rub, useCartQuery, useCategoriesQuery, usePutCartItemMutation, useProductQuery } from '../api'
import { useAppSelector } from '../store'
import { useToast } from '../ui/Toast'
import { Stepper } from '../ui/Stepper'

// Экран 3: карточка товара (LAV-3), кнопка «В корзину» (LAV-4).
export function ProductPage() {
  const id = Number(useParams().id)
  const token = useAppSelector((s) => s.auth.token)
  const { data: p, error, isLoading } = useProductQuery(id)
  const { data: cart } = useCartQuery(undefined, { skip: !token })
  const { data: categories } = useCategoriesQuery()
  const [put, putState] = usePutCartItemMutation()
  const inCart = cart?.items.find((i) => i.product_id === id)
  const [qty, setQty] = useState(1)
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => { if (inCart) setQty(inCart.qty) }, [inCart?.qty]) // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading) return <div className="wrap"><div className="skel" style={{ height: 360 }} /></div>
  if (error || !p) {
    const e = errorOf(error)
    return (
      <div className="wrap empty" data-testid="not-found">
        <h2>{e.code === 'not_found' ? 'Такого товара нет' : 'Не получилось открыть товар'}</h2>
        <p>{e.code === 'not_found' ? 'Возможно, его убрали из каталога.' : e.message}</p>
        <Link className="btn sec" to="/">В каталог</Link>
      </div>
    )
  }

  async function add() {
    if (!token) { navigate('/login', { state: { from: location.pathname } }); return }
    try {
      await put({ productId: id, qty }).unwrap()
      toast(inCart ? 'Количество в корзине обновлено' : 'Добавлено в корзину', 'ok')
    } catch (e) {
      toast(errorOf(e).message, 'err')
    }
  }

  const cat = categories?.find((c) => c.id === p.category_id)
  return (
    <div className="wrap">
      <div className="sm faint" style={{ marginBottom: 14 }}>
        <Link to="/">Каталог</Link> · {cat ? <Link to={`/?category=${cat.id}`} data-testid="product-category">{cat.title}</Link> : '…'}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 1fr)', gap: 36 }}>
        <div className="ph card" style={{ aspectRatio: '1 / 1' }}><img src={p.image} alt="" /></div>
        <div className="col" style={{ gap: 16 }}>
          <span className="mono xs faint">LV-{String(p.id).padStart(4, '0')}</span>
          <h1 style={{ fontSize: 30, fontWeight: 800 }} data-testid="product-title">{p.title}</h1>
          <div className="price" style={{ fontSize: 28 }} data-testid="product-price">{rub(p.price)}</div>
          <div data-testid="product-stock" data-stock={p.stock}>
            {p.stock > 0 ? <span className="chip c-mint">в наличии {p.stock} шт.</span> : <span className="chip c-sand">нет в наличии</span>}
          </div>
          <p className="muted" style={{ margin: 0 }}>{p.description}</p>
          {p.stock > 0 && (
            <div className="row">
              <Stepper value={qty} max={p.stock} onChange={setQty} testid="qty-input" />
              <button className="btn" data-testid="add-to-cart" disabled={putState.isLoading} onClick={add}>
                {inCart ? 'Обновить в корзине' : 'В корзину'}
              </button>
            </div>
          )}
          {inCart && <Link to="/cart" className="sm" style={{ color: 'var(--plum)', fontWeight: 600 }}>В корзине {inCart.qty} шт. Перейти в корзину →</Link>}
        </div>
      </div>
    </div>
  )
}
