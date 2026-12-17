import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { assertApiAllowedByCsp, DEFAULT_API_BASE_URL } from './cspGuard.ts'

/** Hace fallar la build si la API configurada no está permitida por la CSP (ver cspGuard.ts). */
function cspApiGuard(): Plugin {
  return {
    name: 'urvium-csp-api-guard',
    apply: 'build',
    configResolved(config) {
      const apiUrl = (config.env.VITE_API_BASE_URL as string | undefined) ?? DEFAULT_API_BASE_URL
      const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf-8'))
      assertApiAllowedByCsp(apiUrl, {
        'serve.json': read('./public/serve.json').headers,
        'firebase.json': read('./firebase.json').hosting.headers,
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), cspApiGuard()],
})
