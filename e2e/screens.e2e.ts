import { expect, test, type Page } from '@playwright/test'
import { setUp, type Role } from './backend'

/**
 * Una captura de cada página y de sus diálogos, con datos fijos. Sirven para
 * comprobar que un cambio interno (por ejemplo, dividir una página en
 * componentes) no cambia nada de lo que se ve.
 */

/** Avisos de la política de contenido (CSP) que ha dado cada página. */
const cspReports = new WeakMap<Page, string[]>()

async function open(page: Page, path: string, role: Role | null, ready: string) {
  const reports: string[] = []
  cspReports.set(page, reports)
  page.on('console', (message) => {
    if (/Content.Security.Policy/i.test(message.text())) reports.push(message.text())
  })
  await setUp(page, role)
  await page.goto(path)
  await expect(page.getByText(ready).first()).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

async function shot(page: Page, name: string) {
  // Las fotos se piden aparte: se espera a que estén pintadas.
  await page.waitForFunction(() =>
    Array.from(document.images).every((img) => img.complete && img.naturalWidth > 0),
  )
  // El contenido largo se desplaza dentro de su propio contenedor, que una
  // captura de página completa no despliega: se agranda la ventana hasta
  // que quepa entero.
  const height = await page.evaluate(() => {
    const scrollers = Array.from(document.querySelectorAll<HTMLElement>('body *')).filter(
      (el) => /auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight,
    )
    return Math.max(
      document.documentElement.scrollHeight,
      ...scrollers.map((el) => el.getBoundingClientRect().top + el.scrollHeight),
    )
  })
  await page.setViewportSize({ width: 1280, height: Math.max(800, Math.ceil(height)) })
  await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true })
  await page.setViewportSize({ width: 1280, height: 800 })
  // La CSP de serve.json solo informa (D3): si algo de la página la
  // incumpliera, aquí se vería antes de activarla de verdad.
  expect(cspReports.get(page)).toEqual([])
}

const modal = (page: Page) => page.locator('.modal-card')

test.describe('sin sesión', () => {
  test('login', async ({ page }) => {
    await open(page, '/login', null, 'Contraseña')
    await shot(page, 'login')
  })

  test('recuperar contraseña', async ({ page }) => {
    await open(page, '/recuperar-contrasena', null, 'Email')
    await shot(page, 'recuperar-contrasena')
  })

  test('aceptar invitación', async ({ page }) => {
    await open(page, '/aceptar-invitacion?email=nuevo.op%40urvium.test&code=K7P2QX', null, 'Contraseña')
    await shot(page, 'aceptar-invitacion')
  })
})

test.describe('incidencias', () => {
  test('listado de abiertas', async ({ page }) => {
    await open(page, '/incidencias', 'SUPER_ADMIN', 'Contenedor desbordado')
    await shot(page, 'incidencias')
  })

  test('listado de todas', async ({ page }) => {
    await open(page, '/incidencias?status=ALL', 'SUPER_ADMIN', 'Farola apagada')
    await shot(page, 'incidencias-todas')
  })

  test('detalle abierta, con foto, y diálogo de eliminar', async ({ page }) => {
    await open(page, '/incidencias/inc-1', 'SUPER_ADMIN', 'Bache en la calzada')
    await shot(page, 'detalle-abierta')
    await page.getByRole('button', { name: 'Eliminar incidencia' }).click()
    await expect(modal(page)).toBeVisible()
    await shot(page, 'detalle-dialogo-eliminar')
  })

  test('detalle asignada y diálogo de quitar asignación', async ({ page }) => {
    await open(page, '/incidencias/inc-2', 'SUPER_ADMIN', 'Farola apagada')
    await expect(page.getByRole('button', { name: 'Reasignar' })).toBeVisible()
    await shot(page, 'detalle-asignada')
    await page.getByRole('button', { name: 'Quitar asignación' }).click()
    await expect(modal(page)).toBeVisible()
    await shot(page, 'detalle-dialogo-quitar-asignacion')
  })

  test('detalle resuelta y diálogo de reabrir', async ({ page }) => {
    await open(page, '/incidencias/inc-3', 'SUPER_ADMIN', 'Pintadas en la fachada del colegio')
    await shot(page, 'detalle-resuelta')
    await page.getByRole('button', { name: 'Reabrir incidencia' }).click()
    await expect(modal(page)).toBeVisible()
    await shot(page, 'detalle-dialogo-reabrir')
  })

  test('detalle visto por un administrador municipal', async ({ page }) => {
    // Sin zona de eliminar: un MUNICIPAL_ADMIN solo puede borrar resueltas.
    await open(page, '/incidencias/inc-1', 'MUNICIPAL_ADMIN', 'Bache en la calzada')
    await expect(page.getByText('Marta Gil')).toBeVisible()
    await shot(page, 'detalle-admin-municipal')
  })

  test('mapa', async ({ page }) => {
    await open(page, '/mapa', 'SUPER_ADMIN', 'En resolución')
    await expect(page.locator('.map-container')).toBeVisible()
    await shot(page, 'mapa')
  })
})

test.describe('administración', () => {
  test('estadísticas', async ({ page }) => {
    await open(page, '/estadisticas', 'SUPER_ADMIN', 'Jorge Ruiz')
    await shot(page, 'estadisticas')
  })

  test('usuarios', async ({ page }) => {
    await open(page, '/usuarios', 'SUPER_ADMIN', 'Marta Gil')
    await shot(page, 'usuarios')
  })

  test('usuarios: eliminar al último administrador', async ({ page }) => {
    await open(page, '/usuarios', 'SUPER_ADMIN', 'Marta Gil')
    await page.getByRole('row', { name: /Marta Gil/ }).getByRole('button', { name: 'Eliminar' }).click()
    await expect(modal(page)).toBeVisible()
    await shot(page, 'usuarios-dialogo-eliminar')
    await modal(page).getByRole('button', { name: 'Eliminar' }).click()
    await expect(modal(page).getByText('Último administrador eliminado')).toBeVisible()
    await shot(page, 'usuarios-dialogo-ultimo-admin')
  })

  test('usuarios: eliminar a un operario con incidencias', async ({ page }) => {
    await open(page, '/usuarios', 'SUPER_ADMIN', 'Jorge Ruiz')
    await page.getByRole('row', { name: /Jorge Ruiz/ }).getByRole('button', { name: 'Eliminar' }).click()
    await modal(page).getByRole('button', { name: 'Eliminar' }).click()
    await expect(modal(page).getByText('Incidencias sin operario')).toBeVisible()
    await shot(page, 'usuarios-dialogo-sin-operario')
  })

  test('usuarios: dar de baja un municipio', async ({ page }) => {
    await open(page, '/usuarios', 'SUPER_ADMIN', 'Marta Gil')
    await page.locator('select', { has: page.locator('option', { hasText: 'Provincia…' }) }).selectOption('28')
    await page.getByPlaceholder('Nombre del municipio…').fill('Alc')
    await page.getByRole('button', { name: 'Alcalá de Henares' }).click()
    await shot(page, 'usuarios-municipio-elegido')
    await page.getByRole('button', { name: 'Dar de baja este municipio' }).click()
    await expect(modal(page)).toBeVisible()
    await shot(page, 'usuarios-dialogo-baja-municipio')
  })

  test('invitaciones', async ({ page }) => {
    await open(page, '/usuarios', 'SUPER_ADMIN', 'Marta Gil')
    await page.getByRole('button', { name: 'Invitaciones' }).click()
    await expect(page.getByText('nuevo.op@urvium.test')).toBeVisible()
    await shot(page, 'invitaciones')
  })

  test('municipios cliente y diálogo de baja', async ({ page }) => {
    await open(page, '/municipios-cliente', 'SUPER_ADMIN', 'Alcalá de Henares')
    await shot(page, 'municipios-cliente')
    await page.getByRole('button', { name: 'Dar de baja' }).first().click()
    await expect(modal(page)).toBeVisible()
    await shot(page, 'municipios-cliente-dialogo-baja')
  })

  test('purga anual y sus diálogos', async ({ page }) => {
    await open(page, '/purga-anual', 'SUPER_ADMIN', '2023')
    await shot(page, 'purga-anual')
    await page.getByRole('button', { name: 'Confirmar y eliminar' }).click()
    await expect(modal(page)).toBeVisible()
    await shot(page, 'purga-dialogo-confirmar')
    await page.locator('.modal-overlay').click({ position: { x: 5, y: 5 } })
    await expect(modal(page)).toBeHidden()
    await page.getByRole('button', { name: 'Cancelar batch' }).click()
    await expect(modal(page)).toBeVisible()
    await shot(page, 'purga-dialogo-cancelar')
  })
})
