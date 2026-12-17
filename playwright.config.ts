import { defineConfig } from '@playwright/test'

/**
 * Tests de capturas (T3). Se compara cada página con su captura de
 * referencia, píxel a píxel. Las referencias llevan el sistema en el nombre
 * (`-win32`) y se graban en Windows, igual que el job del CI que las comprueba.
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: '*.e2e.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  expect: {
    toHaveScreenshot: { maxDiffPixels: 0, animations: 'disabled', caret: 'hide' },
  },
  use: {
    baseURL: 'http://localhost:4173',
    browserName: 'chromium',
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    locale: 'es-ES',
    timezoneId: 'Europe/Madrid',
    colorScheme: 'light',
  },
  webServer: {
    // `serve` con public/serve.json, como en producción: así las capturas
    // también comprueban la política de contenido (CSP).
    command: 'npm run build && npx serve -s dist -l 4173',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
    timeout: 180_000,
    // Valores fijos, para que no dependan del .env de cada uno: la clave del
    // mapa solo tiene que existir (Google Maps está simulado).
    env: {
      VITE_API_BASE_URL: 'https://api.urvium.es/',
      VITE_GOOGLE_MAPS_API_KEY: 'clave-de-captura',
    },
  },
})
