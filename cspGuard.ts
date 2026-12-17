// Comprueba, al compilar, que la API a la que apunta la build está permitida
// por la CSP (connect-src) de serve.json y firebase.json.
//
// El 17/12/2026 la variable VITE_API_BASE_URL de Railway apuntaba aún a un
// dominio que la CSP no permitía: el navegador bloqueó todas las llamadas y el
// portal se quedó en «No se ha podido conectar con el servidor». Con esto, una
// build así falla en Railway y el despliegue anterior sigue sirviendo.
//
// Solo funciones puras: vite.config.ts lee los archivos y llama a
// assertApiAllowedByCsp; los tests lo prueban con los archivos reales.

/** La misma URL por defecto que src/api/client.ts. */
export const DEFAULT_API_BASE_URL = 'https://api.urvium.es/'

interface HeaderRule {
  source?: string
  headers?: Array<{ key?: string; value?: string }>
}

/** Fuentes de connect-src en la regla "**" de una lista de cabeceras (serve.json o firebase.json). */
export function connectSources(rules: unknown[]): string[] {
  const csp = (rules as HeaderRule[])
    .filter((r) => r.source === '**')
    .flatMap((r) => r.headers ?? [])
    .filter((h) => h.key === 'Content-Security-Policy')
    .map((h) => h.value ?? '')
    .pop()
  const directive = csp
    ?.split(';')
    .map((d) => d.trim().split(/\s+/))
    .find(([name]) => name === 'connect-src')
  return directive ? directive.slice(1) : []
}

/** Si una URL encaja con alguna fuente de la CSP: origen exacto o comodín «https://*.dominio». */
export function isAllowedBy(url: string, sources: string[]): boolean {
  const { protocol, host } = new URL(url)
  return sources.some((source) => {
    const match = /^(https?:)\/\/(\*\.)?([^/]+)\/?$/.exec(source)
    if (!match || match[1] !== protocol) return false
    const [, , wildcard, sourceHost] = match
    return wildcard ? host.endsWith(`.${sourceHost}`) : host === sourceHost
  })
}

/** Lanza un error si la API no está permitida en alguno de los archivos de configuración. */
export function assertApiAllowedByCsp(apiUrl: string, configs: Record<string, unknown[]>): void {
  for (const [file, rules] of Object.entries(configs)) {
    const sources = connectSources(rules)
    if (!isAllowedBy(apiUrl, sources)) {
      throw new Error(
        `La API de esta build (${apiUrl}, de VITE_API_BASE_URL) no está permitida por connect-src en ${file}: ` +
          `el navegador bloquearía todas las llamadas y el portal no conectaría. ` +
          `Usa ${DEFAULT_API_BASE_URL} o añade el dominio a la CSP de serve.json y firebase.json.`,
      )
    }
  }
}
