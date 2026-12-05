import { expect, test } from '@playwright/test'
import { allProducts, loginUi, PASSWORD, productWithStock, registerApi, uniqueEmail } from './helpers'

// Приёмка базы 1.0.0 (спека «Лавки», раздел 13). Зелёный прогон = база готова к релизу.

test.describe('1.0.0 · вход', () => {
  test('регистрация, выход, неверный пароль, вход', async ({ page }) => {
    const email = uniqueEmail('reg')
    await page.goto('/register')
    await page.getByTestId('auth-name').fill('Аня')
    await page.getByTestId('auth-email').fill(email)
    await page.getByTestId('auth-password').fill(PASSWORD)
    await page.getByTestId('auth-submit').click()
    await expect(page.getByTestId('header-user')).toHaveText('Аня')

    await page.getByTestId('logout').click()
    await expect(page.getByTestId('auth-submit')).toBeVisible()

    await page.getByTestId('auth-email').fill(email)
    await page.getByTestId('auth-password').fill('wrong-password')
    await page.getByTestId('auth-submit').click()
    await expect(page.getByTestId('form-error')).toBeVisible()
    await expect(page.getByTestId('header-user')).toHaveCount(0)

    await loginUi(page, email)
    await expect(page.getByTestId('header-user')).toHaveText('Аня')
  })

  test('контракт входа: коды ошибок', async ({ request }) => {
    const { email, headers } = await registerApi(request, 'codes')
    const dup = await request.post('/api/v1/auth/register', { data: { email, password: PASSWORD, name: 'Дубль' } })
    expect(dup.status(), 'та же почта → 409').toBe(409)
    expect((await dup.json()).code).toBe('email_taken')
    const short = await request.post('/api/v1/auth/register', { data: { email: uniqueEmail('short'), password: '123', name: 'Коротко' } })
    expect(short.status(), 'пароль короче 8 → 422').toBe(422)
    const bad = await request.post('/api/v1/auth/login', { data: { email, password: 'nope-nope' } })
    expect(bad.status()).toBe(401)
    expect((await bad.json()).code).toBe('bad_credentials')
    expect((await request.get('/api/v1/me')).status(), 'без токена → 401').toBe(401)
    const me = await request.get('/api/v1/me', { headers })
    expect(me.status()).toBe(200)
    expect((await me.json()).email).toBe(email)
  })
})

test.describe('1.0.0 · каталог', () => {
  test('лента целиком по курсору без дублей', async ({ request }) => {
    const all = await allProducts(request)
    expect(all.length, 'сид: 1000 товаров').toBe(1000)
    expect(new Set(all.map((p) => p.id)).size, 'без дублей').toBe(all.length)
    const big = await request.get('/api/v1/products', { params: { limit: '51' } })
    expect(big.status(), 'limit 51 → 422').toBe(422)
  })

  test('лента в браузере листается до конца по категории', async ({ page, request }) => {
    const cats = (await (await request.get('/api/v1/categories')).json()) as { id: number; title: string }[]
    expect(cats.length).toBeGreaterThan(1)
    const cat = cats[cats.length - 1]
    const expected = await allProducts(request, cat.id)
    expect(expected.every((p) => p.category_id === cat.id), 'фильтр по категории в API').toBe(true)

    await page.goto('/')
    await page.getByTestId(`cat-${cat.id}`).click()
    await expect(page).toHaveURL(new RegExp(`category=${cat.id}`))
    const end = page.getByTestId('feed-end')
    for (let i = 0; i < 60 && !(await end.isVisible()); i++) {
      await page.mouse.wheel(0, 4000)
      await page.waitForTimeout(250)
    }
    await expect(end).toBeVisible()
    const cards = page.getByTestId('product-card')
    const ids = await cards.evaluateAll((els) => els.map((e) => Number(e.getAttribute('data-id'))))
    expect(ids.length, 'в ленте все товары категории').toBe(expected.length)
    expect(new Set(ids).size, 'без дублей').toBe(ids.length)
    const catsOnCards = await cards.evaluateAll((els) => els.map((e) => Number(e.getAttribute('data-category'))))
    expect(catsOnCards.every((c) => c === cat.id), 'только выбранная категория').toBe(true)
  })

  test('карточка товара и 404', async ({ page, request }) => {
    const p = await productWithStock(request, 1)
    await page.goto('/')
    await page.goto(`/products/${p.id}`)
    await expect(page.getByTestId('product-title')).toHaveText(p.title)
    await expect(page.getByTestId('product-stock')).toHaveAttribute('data-stock', String(p.stock))
    expect((await request.get('/api/v1/products/99999999')).status()).toBe(404)
    await page.goto('/products/99999999')
    await expect(page.getByTestId('not-found')).toBeVisible()
  })
})

test.describe('1.0.0 · корзина и заказ', () => {
  test('корзина: добавить, изменить, больше остатка, удалить', async ({ page, request }) => {
    const { email, headers } = await registerApi(request, 'cart')
    const p = await productWithStock(request, 3)
    await loginUi(page, email)

    await page.goto(`/products/${p.id}`)
    await page.getByTestId('add-to-cart').click()
    await expect(page.getByTestId('cart-count')).toHaveText('1')

    await page.goto('/cart')
    const row = page.locator(`[data-testid="cart-item"][data-id="${p.id}"]`)
    await expect(row).toHaveAttribute('data-qty', '1')
    await row.getByRole('button', { name: 'больше' }).click()
    await expect(row).toHaveAttribute('data-qty', '2')
    await expect(page.getByTestId('cart-total')).toHaveAttribute('data-total', String(p.price * 2))

    // Больше остатка: бэкенд отвечает 422, фронт показывает ошибку, количество не меняется.
    await row.getByTestId('cart-qty').fill(String(p.stock + 1))
    await expect(page.getByTestId('toast')).toBeVisible()
    await expect(row).toHaveAttribute('data-qty', '2')
    const over = await request.put(`/api/v1/cart/items/${p.id}`, { headers, data: { qty: p.stock + 1 } })
    expect(over.status(), 'qty больше остатка → 422').toBe(422)
    expect((await over.json()).code).toBe('not_enough_stock')
    expect((await request.put('/api/v1/cart/items/99999999', { headers, data: { qty: 1 } })).status(), 'нет товара → 404').toBe(404)

    await row.getByTestId('cart-remove').click()
    await expect(page.getByTestId('cart-empty')).toBeVisible()
    expect((await request.get('/api/v1/cart')).status(), 'корзина без токена → 401').toBe(401)
  })

  test('заказ: остаток уменьшился, корзина пуста, заказ в «Моих заказах»', async ({ page, request }) => {
    const { email } = await registerApi(request, 'order')
    const p = await productWithStock(request, 3)
    await loginUi(page, email)

    await page.goto(`/products/${p.id}`)
    await page.getByRole('button', { name: 'больше' }).click()
    await page.getByTestId('add-to-cart').click()
    await expect(page.getByTestId('cart-count')).toHaveText('2')
    await page.goto('/cart')
    await page.getByTestId('checkout').click()

    await expect(page.getByTestId('order-page')).toBeVisible()
    const orderId = await page.getByTestId('order-page').getAttribute('data-id')
    await expect(page.locator(`[data-testid="order-item"][data-id="${p.id}"]`)).toHaveAttribute('data-qty', '2')

    const after = (await (await request.get(`/api/v1/products/${p.id}`)).json()) as { stock: number }
    expect(after.stock, 'остаток списан').toBe(p.stock - 2)

    await page.goto('/cart')
    await expect(page.getByTestId('cart-empty')).toBeVisible()
    await page.goto('/orders')
    await expect(page.locator(`[data-testid="order-row"][data-id="${orderId}"]`)).toBeVisible()
  })

  test('заказ больше остатка → 409, пустая корзина → 422', async ({ request }) => {
    const a = await registerApi(request, 'race-a')
    const b = await registerApi(request, 'race-b')
    const p = await productWithStock(request, 2)

    // A кладёт весь остаток, B выкупает одну штуку раньше.
    expect((await request.put(`/api/v1/cart/items/${p.id}`, { headers: a.headers, data: { qty: p.stock } })).status()).toBe(200)
    expect((await request.put(`/api/v1/cart/items/${p.id}`, { headers: b.headers, data: { qty: 1 } })).status()).toBe(200)
    expect((await request.post('/api/v1/orders', { headers: b.headers })).status()).toBe(201)

    const res = await request.post('/api/v1/orders', { headers: a.headers })
    expect(res.status(), 'не хватило → 409').toBe(409)
    const body = (await res.json()) as { code: string; details: { product_id?: number } }
    expect(body.code).toBe('not_enough_stock')
    expect(body.details.product_id).toBe(p.id)

    const cart = (await (await request.get('/api/v1/cart', { headers: a.headers })).json()) as { items: unknown[] }
    expect(cart.items.length, 'после 409 корзина цела').toBe(1)
    const stock = ((await (await request.get(`/api/v1/products/${p.id}`)).json()) as { stock: number }).stock
    expect(stock, 'после отката остаток не тронут').toBe(p.stock - 1)

    const empty = await request.post('/api/v1/orders', { headers: b.headers })
    expect(empty.status(), 'пустая корзина → 422').toBe(422)
    expect((await empty.json()).code).toBe('cart_empty')
  })

  test('чужой заказ → 404', async ({ page, request }) => {
    const owner = await registerApi(request, 'owner')
    const other = await registerApi(request, 'other')
    const p = await productWithStock(request, 1)
    await request.put(`/api/v1/cart/items/${p.id}`, { headers: owner.headers, data: { qty: 1 } })
    const order = (await (await request.post('/api/v1/orders', { headers: owner.headers })).json()) as { id: number }

    expect((await request.get(`/api/v1/orders/${order.id}`, { headers: owner.headers })).status()).toBe(200)
    const res = await request.get(`/api/v1/orders/${order.id}`, { headers: other.headers })
    expect(res.status(), 'чужой заказ → 404').toBe(404)
    const list = (await (await request.get('/api/v1/orders', { headers: other.headers })).json()) as { items: unknown[] }
    expect(list.items.length, 'в чужом списке заказа нет').toBe(0)

    await loginUi(page, other.email)
    await page.goto(`/orders/${order.id}`)
    await expect(page.getByTestId('not-found')).toBeVisible()
  })
})
