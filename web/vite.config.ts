import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// npm run dev: фронт на :5173, /api уходит на ваш api (:8081).
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': 'http://localhost:8081' },
  },
})
