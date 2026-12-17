# Urvium Web · Portal de gestión municipal

Portal web para que los **administradores municipales** (`MUNICIPAL_ADMIN`) y los **superadministradores** (`SUPER_ADMIN`) gestionen las incidencias urbanas desde la oficina: listado con filtros, detalle, mapa, estadísticas, usuarios e invitaciones, municipios cliente y purga anual. Usa el mismo backend que la app Android (`https://api.urvium.es/`).

El plan de mejoras internas está en [`RoadmapWeb.md`](RoadmapWeb.md).

## Stack

- React 19 y TypeScript, compilado con Vite.
- `react-router-dom` para el enrutado de la SPA.
- `axios` como cliente HTTP. Un interceptor añade el JWT y, ante un 401, borra la sesión y vuelve a `/login`.
- `@react-google-maps/api` para el mapa.
- Sin framework de CSS: estilos propios en `src/index.css`.
- Tests con Vitest, Testing Library y MSW (backend simulado, sin red).

## Puesta en marcha

Necesita la versión de Node de `.nvmrc` (22).

```bash
npm ci
cp .env.example .env   # y rellena las variables
npm run dev
```

| Script | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo de Vite. |
| `npm run build` | Comprueba los tipos (`tsc -b`) y genera `dist/`. |
| `npm run lint` | `oxlint`. |
| `npm test` | Tests unitarios (Vitest). |
| `npm run test:screens` | Compara cada página y sus diálogos con su captura de referencia (Playwright). La primera vez: `npx playwright install chromium`. |
| `npm run test:screens:record` | Vuelve a grabar las referencias. Solo para un cambio visual aprobado, en Windows, y mirando después las imágenes nuevas. |
| `npm start` | Sirve `dist/` con `serve`, como en producción. |

### Variables de entorno (`.env`)

| Variable | Descripción |
| --- | --- |
| `VITE_API_BASE_URL` | URL base del backend, terminada en `/`. Por defecto `https://api.urvium.es/`. |
| `VITE_GOOGLE_MAPS_API_KEY` | API key de Google Maps JavaScript API, restringida por dominio en Google Cloud Console. |

Vite incrusta estas variables en el build, así que el hosting tiene que tenerlas al compilar, no solo al ejecutar. Sin la key de Maps el portal funciona igual; solo el mapa muestra un aviso.

## Autenticación

Usa `POST /auth/login`, el mismo login que la app. El portal rechaza en el cliente las cuentas `CITIZEN` y `OPERATOR` con un mensaje claro. El JWT y el usuario se guardan en `localStorage` (`urvium_portal_token`, `urvium_portal_user`).

## Estructura

```
src/
  api/          llamadas HTTP, cliente axios y mensajes de error
  types/        tipos calcados de los DTOs del backend
  context/      AuthContext (sesión, login y logout)
  hooks/        useMunicipalityNames (nombres de municipio con caché compartida)
  routes/       ProtectedRoute
  components/   Layout, Modal, StatusBadge, AuthenticatedImage
  pages/        una página por ruta; las largas guardan sus piezas sin estado
                en una carpeta propia (users/, statistics/, incidentDetail/)
  test/         servidor MSW, datos de prueba y configuración de los tests
e2e/            tests de capturas (Playwright) y sus referencias
```

## Integración continua

`.github/workflows/ci.yml` ejecuta `npm ci`, build, lint y tests en cada push y pull request a `main`, con el Node de `.nvmrc`.

Un segundo job, en Windows, compara las capturas (`e2e/`), servidas con `serve` y `serve.json` como en producción. Cada captura falla también si la página da algún aviso de la CSP. Usa un backend simulado con datos fijos, un Google Maps de mentira y la hora fija, así que no necesita red ni claves. Las referencias se graban en Windows, porque Chromium no dibuja el texto igual en Linux. Si alguna cambia, el informe con las diferencias se descarga desde la ejecución del CI.

## Despliegue

Es una SPA estática: `npm run build` genera `dist/`.

### Ahora: Railway

`railway.json` construye con Nixpacks y arranca con `npm start` (`serve -s dist`). El portal se sirve en `www.urvium.es`.

`public/serve.json`, que Vite copia a `dist/`, añade las cabeceras de seguridad (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` y `Permissions-Policy`). Funciona igual en cualquier hosting que use `serve`.

También lleva una política de contenido (CSP, `Content-Security-Policy`): solo se ejecutan scripts del portal y de Google Maps, nunca en línea, y nadie puede incrustar el portal. Si se añade un servicio externo nuevo, hay que permitir su dominio en `serve.json` y `firebase.json`, o el navegador lo bloqueará (las capturas fallan si una página da un aviso de la CSP). Además, `npm run build` falla si `VITE_API_BASE_URL` apunta a un dominio que la CSP no permite (`cspGuard.ts`): así, una variable mal puesta en Railway no deja el portal sin conectar.

### Destino previsto: Firebase Hosting

Railway es provisional. Con el primer cliente, una administración pública, todo pasa a Google Cloud por el ENS, y la web puede acabar en Firebase Hosting. Para eso se conservan:

- `firebase.json`: sirve `dist/`, redirige las rutas de la SPA a `index.html`, cachea los archivos con hash y lleva las mismas cabeceras de seguridad que `serve.json`. Un test comprueba que no se separen.
- `.firebaserc.example`: se renombra a `.firebaserc` con el id del proyecto de Firebase.

Pasos para migrar:

```bash
npm install -g firebase-tools
firebase login
firebase init hosting   # proyecto existente; reutiliza el firebase.json
npm run build
firebase deploy
```

Después, en la consola de Firebase Hosting, se añade el dominio propio y su registro DNS. Si se quiere desplegar desde GitHub Actions, hay que crear un workflow nuevo con la acción oficial de Firebase y los secrets `FIREBASE_SERVICE_ACCOUNT`, `VITE_API_BASE_URL` y `VITE_GOOGLE_MAPS_API_KEY`.
