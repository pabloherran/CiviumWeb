import { setupServer } from 'msw/node'
import { apiClient } from '../api/client'

/** Backend simulado: cada test declara las respuestas que necesita. */
export const server = setupServer()

/** URL completa de un endpoint del backend, igual que la construye axios. */
export function api(path: string): string {
  return new URL(path, apiClient.defaults.baseURL).toString()
}

export interface RecordedRequest {
  method: string
  url: URL
  body: unknown
}

/** Todas las peticiones que han llegado al backend simulado en el test actual. */
export const requests: RecordedRequest[] = []

server.events.on('request:start', async ({ request }) => {
  const text = await request.clone().text()
  requests.push({
    method: request.method,
    url: new URL(request.url),
    body: text ? JSON.parse(text) : undefined,
  })
})

/** Las peticiones que cambian algo (todo lo que no es GET). */
export function writeRequests(): Array<{ method: string; path: string; body: unknown }> {
  return requests
    .filter((r) => r.method !== 'GET')
    .map((r) => ({ method: r.method, path: r.url.pathname, body: r.body }))
}
