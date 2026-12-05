import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { errorOf, useCategoriesQuery, useLazyProductsQuery, type Product } from '../api'
import { ProductCard, ProductCardSkeleton } from '../ui/ProductCard'

// Экран 2: бесконечная лента с фильтром по категории (LAV-3). Курсор для
// фронта непрозрачный: что бэкенд отдал в next_cursor, то и шлём обратно.
export function CatalogPage() {
  const [params, setParams] = useSearchParams()
  const category = Number(params.get('category')) || null
  const { data: categories } = useCategoriesQuery()
  const [fetchPage] = useLazyProductsQuery()
  const [items, setItems] = useState<Product[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const gen = useRef(0)
  const sentinel = useRef<HTMLDivElement>(null)

  const load = useCallback(async (reset: boolean) => {
    const my = gen.current
    setLoading(true)
    setError(null)
    try {
      const page = await fetchPage({ cursor: reset ? null : cursor, category }).unwrap()
      if (my !== gen.current) return
      setItems((xs) => (reset ? page.items : [...xs, ...page.items]))
      setCursor(page.next_cursor)
      setDone(!page.next_cursor)
    } catch (e) {
      if (my === gen.current) setError(errorOf(e).message)
    } finally {
      if (my === gen.current) setLoading(false)
    }
  }, [fetchPage, cursor, category])

  // Смена категории: новая лента с начала.
  useEffect(() => {
    gen.current++
    setItems([])
    setCursor(null)
    setDone(false)
    void load(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category])

  useEffect(() => {
    const el = sentinel.current
    if (!el || done || loading || error || items.length === 0) return
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) void load(false) }, { rootMargin: '600px' })
    io.observe(el)
    return () => io.disconnect()
  }, [done, loading, error, items.length, load])

  return (
    <>
      <div className="cats" data-testid="categories">
        <button className={category ? '' : 'on'} data-testid="cat-all" onClick={() => setParams({})}>Все</button>
        {categories?.map((c) => (
          <button key={c.id} className={category === c.id ? 'on' : ''} data-testid={`cat-${c.id}`} onClick={() => setParams({ category: String(c.id) })}>{c.title}</button>
        ))}
      </div>
      <div className="wrap">
        <div className="grid" data-testid="feed">
          {items.map((p) => <ProductCard key={p.id} p={p} />)}
          {loading && Array.from({ length: items.length ? 4 : 12 }, (_, i) => <ProductCardSkeleton key={`s${i}`} />)}
        </div>
        {error && (
          <div className="empty">
            <h2>Лента не загрузилась</h2>
            <p data-testid="feed-error">{error}</p>
            <button className="btn sec" onClick={() => void load(items.length === 0)}>Повторить</button>
          </div>
        )}
        {!loading && !error && done && (items.length === 0
          ? <div className="empty" data-testid="feed-end"><h2>Здесь пока пусто</h2></div>
          : <div className="empty sm faint" data-testid="feed-end">Это все товары: {items.length}</div>)}
        <div ref={sentinel} style={{ height: 1 }} />
      </div>
    </>
  )
}
