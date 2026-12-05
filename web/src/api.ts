// API-слой по api/openapi.yaml (база 1.0.0). Типы повторяют схемы контракта:
// меняется контракт, меняется и этот файл, в том же PR.
import { createApi, fetchBaseQuery, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react'
import type { RootState } from './store'
import { loggedOut } from './auth'

export type ApiError = { code: string; message: string; details: Record<string, unknown> }
export type User = { id: number; email: string; name: string }
export type AuthResponse = { access_token: string; user: User }
export type Meta = { version: string; features: string[] }
export type Category = { id: number; title: string }
export type Product = { id: number; category_id: number; title: string; description: string; price: number; stock: number; image: string }
export type Page<T> = { items: T[]; next_cursor: string | null }
export type CartItem = { product_id: number; title: string; price: number; qty: number; stock: number; image: string }
export type Cart = { items: CartItem[]; total: number }
export type OrderItem = { product_id: number; title: string; qty: number; price: number }
export type Order = { id: number; status: string; total: number; created_at: string; items: OrderItem[] }

const raw = fetchBaseQuery({
  baseUrl: '/api/v1',
  prepareHeaders: (h, { getState }) => {
    const token = (getState() as RootState).auth.token
    if (token) h.set('Authorization', `Bearer ${token}`)
    return h
  },
})

// 401 на защищённой ручке: токен истёк или кривой, выходим.
const baseQuery: typeof raw = async (args, api, extra) => {
  const res = await raw(args, api, extra)
  if (res.error?.status === 401 && (api.getState() as RootState).auth.token) api.dispatch(loggedOut())
  return res
}

// errorOf достаёт {code, message} из ответа бэкенда. Бэкенд не ответил по
// контракту (упал, не запущен): показываем понятный текст.
export function errorOf(e: unknown): ApiError {
  const err = e as FetchBaseQueryError | undefined
  if (err && typeof err === 'object' && 'data' in err && err.data && typeof err.data === 'object' && 'code' in (err.data as object)) {
    return err.data as ApiError
  }
  const status = err && 'status' in err ? err.status : 'unknown'
  return { code: 'transport', message: `Бэкенд не ответил по контракту (${String(status)}). Проверь docker compose logs api`, details: {} }
}

export const api = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: ['Cart', 'Orders', 'Product', 'Me'],
  endpoints: (b) => ({
    meta: b.query<Meta, void>({ query: () => '/meta' }),
    register: b.mutation<AuthResponse, { email: string; password: string; name: string }>({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
    }),
    login: b.mutation<AuthResponse, { email: string; password: string }>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
    }),
    me: b.query<User, void>({ query: () => '/me', providesTags: ['Me'] }),
    categories: b.query<Category[], void>({ query: () => '/categories' }),
    products: b.query<Page<Product>, { cursor?: string | null; category?: number | null; limit?: number }>({
      query: ({ cursor, category, limit = 20 }) => ({
        url: '/products',
        params: { limit, ...(cursor ? { cursor } : {}), ...(category ? { category } : {}) },
      }),
      providesTags: ['Product'],
    }),
    product: b.query<Product, number>({ query: (id) => `/products/${id}`, providesTags: ['Product'] }),
    cart: b.query<Cart, void>({ query: () => '/cart', providesTags: ['Cart'] }),
    putCartItem: b.mutation<Cart, { productId: number; qty: number }>({
      query: ({ productId, qty }) => ({ url: `/cart/items/${productId}`, method: 'PUT', body: { qty } }),
      invalidatesTags: ['Cart'],
    }),
    deleteCartItem: b.mutation<void, number>({
      query: (productId) => ({ url: `/cart/items/${productId}`, method: 'DELETE' }),
      invalidatesTags: ['Cart'],
    }),
    createOrder: b.mutation<Order, void>({
      query: () => ({ url: '/orders', method: 'POST' }),
      invalidatesTags: ['Cart', 'Orders', 'Product'],
    }),
    orders: b.query<Page<Order>, { cursor?: string | null }>({
      query: ({ cursor }) => ({ url: '/orders', params: { limit: 20, ...(cursor ? { cursor } : {}) } }),
      providesTags: ['Orders'],
    }),
    order: b.query<Order, number>({ query: (id) => `/orders/${id}`, providesTags: ['Orders'] }),
  }),
})

export const {
  useMetaQuery, useRegisterMutation, useLoginMutation, useMeQuery, useCategoriesQuery,
  useLazyProductsQuery, useProductQuery, useCartQuery, usePutCartItemMutation, useDeleteCartItemMutation,
  useCreateOrderMutation, useLazyOrdersQuery, useOrderQuery,
} = api

export const rub = (kop: number) => `${Math.round(kop / 100).toLocaleString('ru-RU')} ₽`
