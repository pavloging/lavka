import { defineConfig } from '@playwright/test'

// Приёмка базы 1.0.0. Магазин должен быть поднят: make up.
// BASE_URL: http://web внутри compose (make accept), http://localhost:8080 снаружи.
export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'report' }]],
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:8080',
    locale: 'ru-RU',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
})
