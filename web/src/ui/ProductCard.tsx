import { Link } from 'react-router-dom'
import { rub, type Product } from '../api'

export function ProductCard({ p }: { p: Product }) {
  return (
    <Link to={`/products/${p.id}`} className="card pcard" data-testid="product-card" data-id={p.id} data-category={p.category_id}>
      <div className="ph">
        <img src={p.image} alt="" loading="lazy" />
        {p.stock === 0 ? <span className="chip c-sand">нет в наличии</span> : p.stock <= 3 ? <span className="chip c-coral">осталось {p.stock}</span> : null}
      </div>
      <div className="ptitle">{p.title}</div>
      <div className="price">{rub(p.price)}</div>
    </Link>
  )
}

export function ProductCardSkeleton() {
  return (
    <div className="card pcard">
      <div className="skel" style={{ aspectRatio: '4 / 3' }} />
      <div className="skel" style={{ height: 12, width: '80%' }} />
      <div className="skel" style={{ height: 16, width: '40%' }} />
    </div>
  )
}
