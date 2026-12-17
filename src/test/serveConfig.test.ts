import { describe, expect, it } from 'vitest'
import firebaseJsonRaw from '../../firebase.json?raw'
import serveJsonRaw from '../../public/serve.json?raw'

interface HeaderRule {
  source: string
  headers: Array<{ key: string; value: string }>
}

const config = JSON.parse(serveJsonRaw) as { headers: HeaderRule[] }

/** Cabeceras que `serve` aplica a una ruta: las reglas se aplican en orden y la última gana. */
function headersFor(sources: string[]): Record<string, string> {
  const result: Record<string, string> = {}
  for (const rule of config.headers.filter((r) => sources.includes(r.source))) {
    for (const h of rule.headers) result[h.key] = h.value
  }
  return result
}

function headersForEveryPath(): Record<string, string> {
  return headersFor(['**'])
}

const SECURITY_HEADERS = ['X-Frame-Options', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy']

describe('serve.json: cabeceras de seguridad', () => {
  it('impide incrustar el portal en otra web', () => {
    expect(headersForEveryPath()['X-Frame-Options']).toBe('DENY')
  })

  it('no deja que el navegador adivine el tipo de los archivos', () => {
    expect(headersForEveryPath()['X-Content-Type-Options']).toBe('nosniff')
  })

  it('no manda la URL completa a otros sitios', () => {
    expect(headersForEveryPath()['Referrer-Policy']).toBe('strict-origin-when-cross-origin')
  })

  it('bloquea cámara, micrófono y ubicación, pero deja la pantalla completa del mapa', () => {
    const policy = headersForEveryPath()['Permissions-Policy']
    for (const feature of ['camera=()', 'microphone=()', 'geolocation=()', 'payment=()']) {
      expect(policy).toContain(feature)
    }
    expect(policy).toContain('fullscreen=(self)')
  })
})

describe('serve.json: caché', () => {
  it('los archivos con hash de assets/ se guardan un año sin volver a preguntar', () => {
    expect(headersFor(['**', 'assets/**'])['Cache-Control']).toBe('public, max-age=31536000, immutable')
  })

  it('index.html y el resto se revalidan siempre, para que una versión nueva llegue en el acto', () => {
    expect(headersForEveryPath()['Cache-Control']).toBe('no-cache')
  })

  it('assets/ conserva las cabeceras de seguridad', () => {
    const assets = headersFor(['**', 'assets/**'])
    for (const key of SECURITY_HEADERS) expect(assets[key]).toBe(headersForEveryPath()[key])
  })
})

describe('firebase.json', () => {
  it('lleva las mismas cabeceras de seguridad que serve.json', () => {
    const firebase = JSON.parse(firebaseJsonRaw) as { hosting: { headers: HeaderRule[] } }
    const rule = firebase.hosting.headers.find((r) => r.source === '**')
    const firebaseHeaders = Object.fromEntries((rule?.headers ?? []).map((h) => [h.key, h.value]))
    for (const key of SECURITY_HEADERS) expect(firebaseHeaders[key], key).toBe(headersForEveryPath()[key])
  })
})
