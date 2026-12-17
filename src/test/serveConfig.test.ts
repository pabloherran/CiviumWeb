import { describe, expect, it } from 'vitest'
import firebaseJsonRaw from '../../firebase.json?raw'
import serveJsonRaw from '../../public/serve.json?raw'

interface HeaderRule {
  source: string
  headers: Array<{ key: string; value: string }>
}

const config = JSON.parse(serveJsonRaw) as { headers: HeaderRule[] }

/** Cabeceras que `serve` aplica a una ruta cualquiera de la web. */
function headersForEveryPath(): Record<string, string> {
  const rule = config.headers.find((r) => r.source === '**')
  return Object.fromEntries((rule?.headers ?? []).map((h) => [h.key, h.value]))
}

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

describe('firebase.json', () => {
  it('lleva las mismas cabeceras de seguridad que serve.json', () => {
    const firebase = JSON.parse(firebaseJsonRaw) as { hosting: { headers: HeaderRule[] } }
    const rule = firebase.hosting.headers.find((r) => r.source === '**')
    expect(Object.fromEntries((rule?.headers ?? []).map((h) => [h.key, h.value]))).toEqual(
      headersForEveryPath(),
    )
  })
})
