import { describe, expect, it } from 'vitest'
import firebaseJsonRaw from '../../firebase.json?raw'
import serveJsonRaw from '../../public/serve.json?raw'
import { assertApiAllowedByCsp, connectSources, isAllowedBy } from '../../cspGuard.ts'

const serveRules = (JSON.parse(serveJsonRaw) as { headers: unknown[] }).headers
const firebaseRules = (JSON.parse(firebaseJsonRaw) as { hosting: { headers: unknown[] } }).hosting.headers

describe('cspGuard: la API de la build tiene que estar permitida por la CSP', () => {
  it('acepta api.urvium.es, la API de Urvium', () => {
    expect(() => assertApiAllowedByCsp('https://api.urvium.es/', { 'serve.json': serveRules, 'firebase.json': firebaseRules })).not.toThrow()
  })

  it('rompe la build con un dominio que la CSP no permite, como el que dejó el portal sin conectar el 17/12', () => {
    expect(() =>
      assertApiAllowedByCsp('https://api.dominio-antiguo.example/', { 'serve.json': serveRules, 'firebase.json': firebaseRules }),
    ).toThrow(/https:\/\/api\.dominio-antiguo\.example.*serve\.json/s)
  })

  it('lee connect-src de la regla "**"', () => {
    expect(connectSources(serveRules)).toContain('https://api.urvium.es')
    expect(connectSources(firebaseRules)).toContain('https://api.urvium.es')
  })

  it('entiende los comodines de la CSP, sin aceptar dominios que solo se parecen', () => {
    const sources = ["'self'", 'https://*.googleapis.com']
    expect(isAllowedBy('https://maps.googleapis.com/', sources)).toBe(true)
    expect(isAllowedBy('https://googleapis.com.ejemplo.com/', sources)).toBe(false)
    expect(isAllowedBy('http://maps.googleapis.com/', sources)).toBe(false)
  })

  it('sin CSP en la configuración, también rompe: no se puede comprobar nada', () => {
    expect(() => assertApiAllowedByCsp('https://api.urvium.es/', { 'serve.json': [] })).toThrow(/serve\.json/)
  })
})
