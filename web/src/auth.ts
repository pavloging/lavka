import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { User } from './api'

// В базе 1.0.0 фронт хранит один access-токен на 24 часа в localStorage.
// С расширением «Надёжный вход» (refresh в /meta.features) появится обновление токена.
const KEY = 'lavka.auth'

type AuthState = { token: string | null; user: User | null }

function load(): AuthState {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as AuthState | null
    if (v?.token) return v
  } catch {
    /* повреждённое значение: начинаем с нуля */
  }
  return { token: null, user: null }
}

const slice = createSlice({
  name: 'auth',
  initialState: load,
  reducers: {
    loggedIn: (_s, a: PayloadAction<{ access_token: string; user: User }>) => {
      const v = { token: a.payload.access_token, user: a.payload.user }
      localStorage.setItem(KEY, JSON.stringify(v))
      return v
    },
    loggedOut: () => {
      localStorage.removeItem(KEY)
      return { token: null, user: null }
    },
  },
})

export const { loggedIn, loggedOut } = slice.actions
export default slice.reducer
