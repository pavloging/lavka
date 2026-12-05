import { expect, type APIRequestContext, type Page } from '@playwright/test'

export type Product = { id: number; category_id: number; title: string; price: number; stock: number }

// Каждый прогон регистрирует новых пользователей: приёмка не зависит от
// того, что осталось в базе с прошлого раза.
export const uniqueEmail = (tag: string) => `${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@lavka.test`
export const PASSWORD = 'secret-123'

export async function registerApi(request: APIRequestContext, tag: string) {
  const email = uniqueEmail(tag)
  const res = await request.post('/api/v1/auth/register', { data: { email, password: PASSWORD, name: `Покупатель ${tag}` } })
  expect(res.status(), 'POST /auth/register → 201').toBe(201)
  const body = (await res.json()) as { access_token: string; user: { id: number } }
  return { email, token: body.access_token, headers: { Authorization: `Bearer ${body.access_token}` } }
}

export async function loginUi(page: Page, email: string) {
  await page.goto('/login')
  await page.getByTestId('auth-email').fill(email)
  await page.getByTestId('auth-password').fill(PASSWORD)
  await page.getByTestId('auth-submit').click()
  await expect(page.getByTestId('header-user')).toBeVisible()
}

// Все товары ленты через API по курсору: проверяет пагинацию бэкенда.
export async function allProducts(request: APIRequestContext, category?: number): Promise<Product[]> {
  const out: Product[] = []
  let cursor: string | null = null
  for (let i = 0; i < 200; i++) {
    const params: Record<string, string> = { limit: '50' }
    if (cursor) params.cursor = cursor
    if (category) params.category = String(category)
    const res = await request.get('/api/v1/products', { params })
    expect(res.status(), 'GET /products → 200').toBe(200)
    const page = (await res.json()) as { items: Product[]; next_cursor: string | null }
    out.push(...page.items)
    cursor = page.next_cursor
    if (!cursor) return out
  }
  throw new Error('лента не кончилась за 200 страниц: next_cursor не становится null')
}

// Товар с запасом: остаток не меньше min. Прогоны списывают остаток, поэтому
// берём из тех, где его хватает.
export async function productWithStock(request: APIRequestContext, min: number): Promise<Product> {
  const all = await allProducts(request)
  const p = all.filter((x) => x.stock >= min).sort(() => Math.random() - 0.5)[0]
  if (!p) throw new Error(`нет товара с остатком от ${min}: make reset вернёт сид`)
  return p
}
