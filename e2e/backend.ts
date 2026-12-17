import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { crc32, deflateSync } from 'node:zlib'
import type { Page, Route } from '@playwright/test'

/**
 * Backend simulado para las capturas: datos fijos, sin red. Cada petición a
 * la API se contesta aquí; cualquier otra petición externa se corta, para
 * que la captura no dependa de nada de fuera.
 */

const API = 'https://api.urvium.es/'
const require = createRequire(import.meta.url)

/** Hora fija del navegador (10/12/2026, 10:00 en Madrid). */
export const NOW = Date.UTC(2026, 11, 10, 9, 0, 0)
const DAY = 86_400_000

/** Los dos roles que pueden entrar en el portal. */
export type Role = 'SUPER_ADMIN' | 'MUNICIPAL_ADMIN'

export const users = [
  { id: 'u-super', email: 'super@urvium.test', name: 'Lucía Sanz', role: 'SUPER_ADMIN', municipalityId: null, active: true },
  { id: 'u-admin', email: 'admin.madrid@urvium.test', name: 'Marta Gil', role: 'MUNICIPAL_ADMIN', municipalityId: '28079', active: true },
  { id: 'u-op1', email: 'jorge@urvium.test', name: 'Jorge Ruiz', role: 'OPERATOR', municipalityId: '28079', active: true },
  { id: 'u-op2', email: 'ana@urvium.test', name: 'Ana Torres', role: 'OPERATOR', municipalityId: '28079', active: false },
  { id: 'u-op3', email: 'pablo.op@urvium.test', name: 'Pablo Martín', role: 'OPERATOR', municipalityId: '28005', active: true },
  { id: 'u-cit', email: 'vecino@urvium.test', name: 'Carmen López', role: 'CITIZEN', municipalityId: '28079', active: true },
]

export const incidents = [
  {
    id: 'inc-1',
    title: 'Bache en la calzada',
    description: 'Un bache grande delante del número 3 que obliga a los coches a frenar.',
    category: 'ROADWAY',
    status: 'OPEN',
    createdAt: NOW - 2 * DAY,
    createdBy: 'u-cit',
    latitude: 40.4168,
    longitude: -3.7038,
    reportPhotoUrl: '/uploads/foto-bache.png',
    municipalityId: '28079',
    assignedTo: null,
    assignedToName: null,
    address: 'Calle Mayor, 3, Madrid',
  },
  {
    id: 'inc-2',
    title: 'Farola apagada',
    description: 'La farola de la esquina lleva una semana sin encenderse.',
    category: 'LIGHTING',
    status: 'IN_PROGRESS',
    createdAt: NOW - 6 * DAY,
    createdBy: 'u-cit',
    latitude: 40.42,
    longitude: -3.7,
    municipalityId: '28079',
    assignedTo: 'u-op1',
    assignedToName: 'Jorge Ruiz',
    address: 'Plaza de la Villa, 1, Madrid',
  },
  {
    id: 'inc-3',
    title: 'Pintadas en la fachada del colegio',
    description: 'Pintadas recientes en la pared que da al patio.',
    category: 'GRAFFITI',
    status: 'RESOLVED',
    createdAt: NOW - 20 * DAY,
    createdBy: 'u-cit',
    resolvedBy: 'u-op3',
    latitude: 40.48,
    longitude: -3.36,
    resolutionNote: 'Limpiado con agua a presión.',
    municipalityId: '28005',
    assignedTo: 'u-op3',
    assignedToName: 'Pablo Martín',
    address: null,
  },
  {
    id: 'inc-4',
    title: 'Contenedor desbordado',
    description: 'El contenedor de envases no se ha vaciado esta semana.',
    category: 'WASTE_CONTAINERS',
    status: 'OPEN',
    createdAt: NOW - 1 * DAY,
    createdBy: 'u-cit',
    latitude: 40.4815,
    longitude: -3.3644,
    municipalityId: '28005',
    assignedTo: null,
    assignedToName: null,
    address: 'Calle de la Imagen, 8, Alcalá de Henares',
  },
]

const provinces = [
  { code: '08', name: 'Barcelona' },
  { code: '28', name: 'Madrid' },
]

const municipalities = [
  { ineCode: '28005', nombre: 'Alcalá de Henares', provincia: '28' },
  { ineCode: '28079', nombre: 'Madrid', provincia: '28' },
  { ineCode: '08019', nombre: 'Barcelona', provincia: '08' },
]

const invitations = [
  { id: 'inv-1', code: 'K7P2QX', email: 'nuevo.op@urvium.test', roleToGrant: 'OPERATOR', municipalityId: '28079', createdAt: NOW - DAY, expiresAt: NOW + 6 * DAY, status: 'PENDING' },
  { id: 'inv-2', code: 'M3R8TZ', email: 'admin.alcala@urvium.test', roleToGrant: 'MUNICIPAL_ADMIN', municipalityId: '28005', createdAt: NOW - 9 * DAY, expiresAt: NOW - 2 * DAY, status: 'EXPIRED' },
  { id: 'inv-3', code: 'B5N1WC', email: 'jorge@urvium.test', roleToGrant: 'OPERATOR', municipalityId: '28079', createdAt: NOW - 30 * DAY, expiresAt: NOW - 23 * DAY, status: 'USED' },
]

const purgeBatches = [
  { id: 'pb-2024', year: 2024, status: 'PENDING_CONFIRMATION', incidentCount: 132, preparedAt: NOW - 3 * DAY },
  { id: 'pb-2023', year: 2023, status: 'EXECUTED', incidentCount: 418, preparedAt: NOW - 380 * DAY, confirmedBy: 'u-super', executedAt: NOW - 379 * DAY },
  { id: 'pb-2022', year: 2022, status: 'CANCELLED', incidentCount: 97, preparedAt: NOW - 700 * DAY, cancelledBy: 'u-super', cancelledAt: NOW - 699 * DAY },
]

const statistics = {
  totalCount: 48,
  resolvedCount: 30,
  openCount: 11,
  inProgressCount: 7,
  avgResolutionDays: 4.6,
  byCategory: [
    { category: 'ROADWAY', count: 14 },
    { category: 'LIGHTING', count: 11 },
    { category: 'WASTE_CONTAINERS', count: 9 },
    { category: 'GRAFFITI', count: 8 },
    { category: 'PARKS_AND_GARDENS', count: 6 },
  ],
  byStatus: [
    { status: 'OPEN', count: 11 },
    { status: 'IN_PROGRESS', count: 7 },
    { status: 'RESOLVED', count: 30 },
  ],
  resolvedByPeriod: [
    { label: 'jul 2026', periodStart: Date.UTC(2026, 6, 1), count: 3 },
    { label: 'ago 2026', periodStart: Date.UTC(2026, 7, 1), count: 2 },
    { label: 'sep 2026', periodStart: Date.UTC(2026, 8, 1), count: 6 },
    { label: 'oct 2026', periodStart: Date.UTC(2026, 9, 1), count: 8 },
    { label: 'nov 2026', periodStart: Date.UTC(2026, 10, 1), count: 7 },
    { label: 'dic 2026', periodStart: Date.UTC(2026, 11, 1), count: 4 },
  ],
  operatorRanking: [
    { operatorId: 'u-op1', operatorName: 'Jorge Ruiz', municipalityId: '28079', resolvedCount: 17 },
    { operatorId: 'u-op3', operatorName: 'Pablo Martín', municipalityId: '28005', resolvedCount: 9 },
    { operatorId: 'u-op2', operatorName: 'Ana Torres', municipalityId: '28079', resolvedCount: 4 },
  ],
}

/** Una foto de 4×3 píxeles de colores, que el navegador amplía. */
const PHOTO = makePng(4, 3, [
  [70, 130, 180], [100, 149, 237], [135, 206, 235], [176, 196, 222],
  [85, 107, 47], [107, 142, 35], [154, 205, 50], [189, 183, 107],
  [139, 69, 19], [160, 82, 45], [205, 133, 63], [222, 184, 135],
])

function makePng(width: number, height: number, pixels: number[][]): Buffer {
  const chunk = (type: string, data: Buffer) => {
    const length = Buffer.alloc(4)
    length.writeUInt32BE(data.length)
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(body))
    return Buffer.concat([length, body, crc])
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header.set([8, 2, 0, 0, 0], 8)
  const rows: number[] = []
  for (let y = 0; y < height; y++) {
    rows.push(0, ...pixels.slice(y * width, (y + 1) * width).flat())
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.from(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const FONT_FILES: Record<string, string> = {
  '400': require.resolve('@fontsource/open-sans/files/open-sans-latin-400-normal.woff2'),
  '600': require.resolve('@fontsource/open-sans/files/open-sans-latin-600-normal.woff2'),
  '700': require.resolve('@fontsource/open-sans/files/open-sans-latin-700-normal.woff2'),
}

/** La misma hoja que daría Google Fonts, pero con los archivos locales. */
const FONT_CSS = Object.keys(FONT_FILES)
  .map(
    (weight) => `@font-face {
  font-family: 'Open Sans';
  font-style: normal;
  font-weight: ${weight};
  font-display: block;
  src: url(https://fonts.gstatic.com/local/open-sans-${weight}.woff2) format('woff2');
}`,
  )
  .join('\n')

/**
 * Google Maps de mentira: el cargador de @react-google-maps/api da el script
 * por cargado si ya existe `google.maps.version`. Cada clase acepta cualquier
 * método y no pinta nada, así que el mapa queda como un recuadro vacío fijo.
 */
function installMapsStub() {
  const noop = () => undefined
  const make = () =>
    class {
      constructor() {
        return new Proxy(this, {
          get: (target, prop) => (prop in target ? (target as Record<PropertyKey, unknown>)[prop] : noop),
        })
      }
    }
  const maps: Record<string, unknown> = {
    version: 'captura',
    Map: make(),
    Marker: make(),
    InfoWindow: make(),
    LatLng: make(),
    LatLngBounds: make(),
    Size: make(),
    Point: make(),
    event: { addListener: () => ({ remove: noop }), removeListener: noop, trigger: noop, clearInstanceListeners: noop },
  }
  ;(window as unknown as { google: unknown }).google = { maps }
}

function json(route: Route, body: unknown, status = 200) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    headers: { 'Access-Control-Allow-Origin': '*' },
    body: JSON.stringify(body),
  })
}

async function handleApi(route: Route) {
  const request = route.request()
  const url = new URL(request.url())
  const path = url.pathname.replace(/^\//, '')
  const method = request.method()

  if (method === 'OPTIONS') {
    return route.fulfill({
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE',
      },
    })
  }

  if (path.startsWith('uploads/')) {
    return route.fulfill({ status: 200, contentType: 'image/png', headers: { 'Access-Control-Allow-Origin': '*' }, body: PHOTO })
  }

  if (method === 'GET') {
    if (path === 'incidencias') {
      const status = url.searchParams.get('status')
      return json(route, status ? incidents.filter((i) => i.status === status) : incidents)
    }
    const detail = path.match(/^incidencias\/([^/]+)$/)
    if (detail) {
      const incident = incidents.find((i) => i.id === detail[1])
      return incident ? json(route, incident) : json(route, { error: 'No encontrada' }, 404)
    }
    if (path === 'admin/users') {
      const municipalityId = url.searchParams.get('municipalityId')
      return json(route, municipalityId ? users.filter((u) => u.municipalityId === municipalityId) : users)
    }
    if (path === 'admin/invitations') return json(route, invitations)
    if (path === 'admin/municipios-cliente') return json(route, ['28005', '28079'])
    if (path === 'admin/purge-batches') return json(route, purgeBatches)
    if (path === 'provincias') return json(route, provinces)
    if (path === 'municipios') {
      const province = url.searchParams.get('provincia')
      const query = (url.searchParams.get('query') ?? '').toLowerCase()
      return json(
        route,
        municipalities.filter((m) => m.provincia === province && m.nombre.toLowerCase().startsWith(query)),
      )
    }
    if (path === 'estadisticas') return json(route, statistics)
  }

  if (method === 'DELETE' && path === 'admin/users/u-admin') {
    return json(route, { deleted: true, municipalityId: '28079', remainingAdmins: 0, orphanOperators: 2 })
  }
  if (method === 'DELETE' && path === 'admin/users/u-op1') {
    return json(route, { deleted: true, municipalityId: '28079', orphanedIncidents: 1 })
  }

  throw new Error(`Petición sin respuesta simulada: ${method} ${url.pathname}${url.search}`)
}

/**
 * Prepara la página: hora fija, sesión iniciada (si se pide), Google Maps de
 * mentira, fuentes locales y la API simulada.
 */
export async function setUp(page: Page, role: Role | null) {
  await page.clock.setFixedTime(NOW)

  if (role) {
    const user = users.find((u) => u.role === role)
    await page.addInitScript((stored) => {
      localStorage.setItem('urvium_portal_token', 'token-de-captura')
      localStorage.setItem('urvium_portal_user', stored)
    }, JSON.stringify(user))
  }
  await page.addInitScript(installMapsStub)

  // Primero la regla general (cortar todo lo de fuera) y después las
  // concretas: en Playwright gana la última ruta registrada que coincide.
  await page.route(
    (url) => url.hostname !== 'localhost' && url.hostname !== '127.0.0.1',
    (route) => route.abort(),
  )
  await page.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: FONT_CSS }),
  )
  await page.route('https://fonts.gstatic.com/local/*', (route) => {
    const weight = route.request().url().match(/open-sans-(\d+)\.woff2$/)?.[1] ?? '400'
    return route.fulfill({
      status: 200,
      contentType: 'font/woff2',
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: readFileSync(FONT_FILES[weight]),
    })
  })
  await page.route(`${API}**`, handleApi)
}
