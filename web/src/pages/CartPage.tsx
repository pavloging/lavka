import { Link, useNavigate } from 'react-router-dom'
import { errorOf, rub, useCartQuery, useCreateOrderMutation, useDeleteCartItemMutation, usePutCartItemMutation, type CartItem } from '../api'
import { useToast } from '../ui/Toast'
import { Stepper } from '../ui/Stepper'

// Экран 6: корзина (LAV-4) и оформление заказа (LAV-5).
export function CartPage() {
  const { data: cart, error, isLoading, refetch } = useCartQuery()
  const [createOrder, orderState] = useCreateOrderMutation()
  const toast = useToast()
  const navigate = useNavigate()

  if (isLoading) return <div className="wrap"><div className="skel" style={{ height: 240 }} /></div>
  if (error || !cart) return <div className="wrap empty"><h2>Корзина не загрузилась</h2><p>{errorOf(error).message}</p></div>
  if (cart.items.length === 0) {
    return (
      <div className="wrap empty" data-testid="cart-empty">
        <h2>Корзина пустая</h2>
        <p>Загляни в каталог, там тысяча товаров.</p>
        <Link className="btn" to="/">В каталог</Link>
      </div>
    )
  }

  async function checkout() {
    try {
      const order = await createOrder().unwrap()
      toast(`Заказ №${order.id} оформлен`, 'ok')
      navigate(`/orders/${order.id}`)
    } catch (e) {
      const err = errorOf(e)
      toast(err.message, 'err')
      if (err.code === 'not_enough_stock') refetch()
    }
  }

  return (
    <div className="wrap" style={{ maxWidth: 980 }}>
      <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 14 }}>Корзина <span className="faint">{cart.items.length}</span></h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 300px', gap: 20, alignItems: 'start' }}>
        <div className="card">
          {cart.items.map((i) => <Row key={i.product_id} item={i} />)}
        </div>
        <div className="card col" style={{ padding: 18 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="muted">Итого</span>
            <span className="price" style={{ fontSize: 22 }} data-testid="cart-total" data-total={cart.total}>{rub(cart.total)}</span>
          </div>
          <button className="btn wide" data-testid="checkout" disabled={orderState.isLoading} onClick={checkout}>
            {orderState.isLoading ? 'Оформляю…' : 'Оформить заказ'}
          </button>
          <span className="xs faint">Остаток проверяется при оформлении: не хватило товара, заказ не создастся.</span>
        </div>
      </div>
    </div>
  )
}

function Row({ item }: { item: CartItem }) {
  const [put, putState] = usePutCartItemMutation()
  const [del, delState] = useDeleteCartItemMutation()
  const toast = useToast()

  async function setQty(qty: number) {
    try {
      await put({ productId: item.product_id, qty }).unwrap()
    } catch (e) {
      toast(errorOf(e).message, 'err')
    }
  }

  return (
    <div className="table-row" data-testid="cart-item" data-id={item.product_id} data-qty={item.qty}>
      <div className="thumb"><img src={item.image} alt="" /></div>
      <div>
        <Link to={`/products/${item.product_id}`} style={{ fontWeight: 600 }}>{item.title}</Link>
        <div className="xs faint">{rub(item.price)} за шт. · на складе {item.stock}</div>
      </div>
      <Stepper value={item.qty} max={item.stock} disabled={putState.isLoading} onChange={setQty} testid="cart-qty" />
      <span className="price" style={{ fontSize: 15, minWidth: 90, textAlign: 'right' }}>{rub(item.price * item.qty)}</span>
      <button className="btn ghost sm" data-testid="cart-remove" disabled={delState.isLoading} onClick={() => del(item.product_id)}>Убрать</button>
    </div>
  )
}
