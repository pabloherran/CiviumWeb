# Roadmap de mejoras internas — Urvium Web (portal de gestión)

Hoja de ruta para corregir y optimizar **cómo funciona el portal por dentro**, sin cambiar lo que ve ni lo que hace el administrador. Mismo espíritu que el `Roadmap.md` de la app. Se actualiza a medida que se completan tareas.

## Reglas del roadmap

1. **No se cambia nada visual**: ni colores, ni textos, ni tamaños, ni disposición de las páginas.
2. **No se cambian flujos ni navegación**: cada botón lleva al mismo sitio, con los mismos diálogos y los mismos filtros en la URL.
3. **El backend no cambia por la web**: el portal sigue usando los mismos endpoints con las mismas peticiones.
4. Si una corrección produce un cambio que el usuario pueda notar, aunque sea mínimo, se marca como **⚠️ Requiere decisión** y no se hace sin aprobación.
5. Cada tarea se cierra con: `npm run build` y `npm run lint` sin errores, tests en verde, prueba del caso afectado en el navegador y un commit propio. El hash del commit se anota en la tarea.

**Estados:** `[ ]` pendiente · `[~]` en curso · `[x]` hecho · `⚠️` requiere decisión

## Cómo se verifica cada fase

1. **Compilación y lint limpios**: `tsc -b`, `vite build` y `oxlint`.
2. **Tests en verde**, incluidos los de capturas (T3), que comparan cada página con su referencia píxel a píxel.
3. **Peticiones idénticas**: en las páginas tocadas se comparan las peticiones del navegador antes y después. Solo pueden desaparecer peticiones repetidas, nunca cambiar las que quedan.
4. **Recorrido en el navegador** con un admin municipal y con el super admin: listado con filtros, detalle, mapa, estadísticas, usuarios e invitaciones, municipios cliente y purga, solo mirando.

---

## Estado y cómo retomar (17/12/2026, fases 1–6 terminadas)

**Hecho:**

- **Fase 1** (T1, T2 y H1): PR #1 (`5bd4634`), desplegada el 17/12.
- **Fase 2** (S1, R1, C3, H2 y S3): PR #2 (`58391d4`), desplegada el 17/12. En producción, `www.urvium.es` envía las cabeceras de S1 en todas las rutas. La build salió bien, pero no se ha podido confirmar desde los logs que use Node 22.
- **Fase 3** (R2, R3, S2 y C4): PR #3 (`8f237fc`), desplegada el 17/12. En producción, `index.html` y las rutas salen con `no-cache` y los archivos de `assets/` con `immutable`.
- **Fase 4** (T3, C2 y C1): adelantada por decisión de Pablo del 17/12. PR #4 (`ca51511`), desplegada el 17/12. Las 26 capturas coinciden también en el Windows del CI.
- **Fase 5** (D1–D4): Pablo eligió las cuatro opciones recomendadas el 17/12. PR #5 (`88956a4`), desplegada el 17/12.
- **Fase 6** (D3b): Pablo recorrió el portal sin avisos de la CSP. PR #6 (`771f4f1`), desplegada el 17/12. `www.urvium.es` envía `Content-Security-Policy` y el login carga sin avisos en la consola.
- **Incidente del 17/12, resuelto:** con la CSP activa el portal no conectaba, porque `VITE_API_BASE_URL` en Railway seguía en el dominio antiguo de la marca. Se cambió a `https://api.urvium.es/` (la web ya no usa el nombre antiguo) y desde `b30c3d2` la build falla si la API no está permitida por la CSP (`cspGuard.ts`).
- Decisiones de Pablo del 17/12: conservar Firebase como destino futuro, pasar a Node 22 y arreglar `npm audit` en la fase 2.
- Node 26 está instalado en el PC de Pablo (winget, 17/12). El CI usa el 22 de `.nvmrc`.
- `npm test` ejecuta Vitest. El backend se simula con MSW, y la página de los tests vive en el origen de la API (`vitest.config.ts`) para que jsdom no haga la petición previa de CORS.
- `npm run test:screens` ejecuta las capturas (Playwright, `e2e/`). Necesita `npx playwright install chromium` una vez. Las referencias se graban en Windows con `npm run test:screens:record`.

**Pendiente (solo puede hacerlo Pablo):**

- **R1, con su sesión:** recorrer el listado, las estadísticas, los usuarios y los municipios cliente, y ver que los nombres de municipio salen bien y no se piden otra vez al volver a cada página.
- **R3, con su sesión:** abrir dos veces el detalle de una incidencia con foto y ver en las herramientas de desarrollo («Red») que la segunda vez la foto sale de la caché.
- **DNS de `urvium.es`:** `https://urvium.es` (sin `www`) no funciona. En el proveedor de DNS faltan el CNAME a `7gad4ze6.up.railway.app` y el TXT de verificación `_railway-verify` que pide Railway.
- **H2, Node 22 en Railway:** confirmar en el log de build de Railway que se usa Node 22. Desde aquí no se pueden leer esos logs. La build sale bien y el CI ya usa Node 22, así que el riesgo es bajo.

**Siguiente:** las tareas obligatorias están todas hechas. Quedan tres mejoras opcionales, sin fecha y sin urgencia: T4, C5 y C6. Se hacen solo si Pablo lo pide, cada una con su rama y su PR.

**Saldo de uso:** se restablece el martes 22/12/2026 a las 12:00. Las fases 1–6 se hicieron el 17/12, antes de esa fecha.

**Cómo se trabaja** (igual que en el backend):

1. Rama propia desde `main` al día (`git switch -c <fase>`).
2. Para cada tarea:
   - el código y sus tests, comprobando que el test falla sin el arreglo;
   - `npm run build`, `npm run lint` y los tests, todo limpio;
   - un commit propio, en inglés.
3. Al final de la fase, un commit del roadmap:
   - hash de cada tarea y su `[x]`;
   - filas en el «Registro de cambios»;
   - este apartado y la valoración al día.
4. Se le enseña a Pablo lo que ha cambiado. Cuando diga «Súbela y abre el PR»:
   - push y PR desde Claude in Chrome (`gh` no está instalado), con la descripción en español;
   - esperar al CI unos 4 minutos y dar el resultado sin que haga falta pedirlo.
5. Se fusiona solo cuando Pablo diga «Fusiónalo». La web se sirve desde Railway (`railway.json`). Tras fusionar, comprobar que el despliegue sale bien y que el portal carga.
6. Siempre en español con Pablo.

**Contexto de los otros proyectos:**

- **Backend** (`D:\App Android Ciudadana\Backend\IncidenciasBackend`, 8,5/10): su roadmap está terminado.
  - Desde D5 (17/12), todos los errores llegan con su código real y el cuerpo `{"error": "mensaje en español"}`, que `getErrorMessage` ya lee.
  - Desde D2, el login y la recuperación de contraseña pueden responder 429 con un mensaje claro.
  - La web no tiene que cambiar por ninguna de las dos cosas.
- **Hosting:** Railway es provisional. Con el primer cliente, que será una administración pública, todo pasa a Google Cloud por el ENS (ver «Migración a Google Cloud» en `RoadmapBackend.md`). No hay que atar nada nuevo a Railway.
  - Las cabeceras de S1 y R2 van en `serve.json`, que funciona igual en cualquier hosting que use `serve`.
  - Si la web acaba en Firebase Hosting, que también es de Google, esas cabeceras hay que copiarlas a `firebase.json`.
  - Por eso, en C3 se recomienda **conservar** la configuración de Firebase, documentada como destino futuro.
- **App Android** (9/10): no depende de este roadmap.

---

## Valoración actual: 9,5/10 (17/12/2026)

**Lo que está bien:**

- Es pequeña y legible: unas 4.000 líneas de TypeScript sin dependencias innecesarias.
- Los errores tienen un único sitio (`getErrorMessage`) y nunca se enseña un código HTTP en crudo.
- Los filtros viven en la URL y la sesión caducada (401) se gestiona en un solo interceptor.
- Las fotos se cargan con el token, sin exponerlas.
- Las peticiones obsoletas se descartan en todas las páginas (bandera `cancelled` o `useLatestRequest`).
- CI con build, lint, 62 tests, `npm audit` y 26 capturas comparadas píxel a píxel, servidas como en producción. Cabeceras de seguridad, de caché y CSP en `serve.json`.
- Página en español, peticiones con tiempo límite y cada página se descarga al abrirla.
- Ninguna página pasa de 350 líneas: las largas guardan sus piezas en una carpeta propia.

**Lo que la baja:**

1. Las acciones de estadísticas, usuarios, mapa y purga solo se prueban con capturas, no con tests unitarios (T4, opcional).
2. Quedan cuatro estilos fijos dentro del código, en el login y en la recuperación de contraseña (C5, opcional).
3. `lint` da 12 avisos heredados, que el CI no trata como errores (C6, opcional).

---

## Orden de ejecución propuesto

| Fase | Objetivo | Tareas |
|---|---|---|
| 1. Base | Poder cambiar con seguridad | T1, T2, H1 |
| 2. Seguridad y rendimiento | Proteger el portal y cargar antes | S1, R1, C3, H2, S3 |
| 3. Lo que queda de lo barato | Cerrar los detalles | R2, R3, S2, C4 ✅ |
| 4. Después del 22/12 | Capturas y refactor | T3, C1, C2 ✅ |
| 5. Decisiones | Lo que se nota, decidido por Pablo | D1, D2, D3, D4 ✅ |
| 6. CSP | Activarla tras comprobarla | D3b ✅ |
| Opcional | Mejoras sin urgencia, solo si Pablo las pide | T4, C5, C6 |
| Decisiones | Solo con tu aprobación | D1, D2, D3, D4 |

Se reordenó el 17/12/2026 por el saldo de uso (ver «Estado y cómo retomar»). T3 pasa a la fase 4 porque solo hace falta antes de C1 y C2, que son las tareas que pueden cambiar algo visible.

---

## T. Tests e integración continua

- [x] **T1 · Integración continua en GitHub** — *Base* — `1f45c53`
  - **Arreglo:** sustituir `deploy-firebase.yml` (sin configurar) por un workflow que, en cada push y pull request a `main`, haga `npm ci`, `npm run build` y `npm run lint` con la versión de Node de `.nvmrc`. Hoy `.nvmrc` dice 22 y el workflow usa 20.
  - **Verificación:** sale en verde, y en rojo con un error de tipos metido a propósito.
  - **Hecho:** `ci.yml` sustituye a `deploy-firebase.yml`. Con un error de tipos metido a propósito, `npm run build` falla en local. Falta verlo en verde en GitHub con el PR. Desde T2 también ejecuta `npm test`.

- [x] **T2 · Tests unitarios** — *Base* — `0084544`
  - **Arreglo:** Vitest con Testing Library, y MSW para simular el backend sin red. Lo primero que se cubre:
    - `getErrorMessage`.
    - El interceptor del 401: limpia la sesión y vuelve al login, salvo en el propio login.
    - `AuthContext`: rechaza los roles que no son admin y conserva la sesión al recargar.
    - Los filtros del listado leídos y escritos en la URL.
    - Las acciones del detalle (asignar, quitar asignación, reabrir, borrar), comprobando la petición exacta que se envía.
  - **Verificación:** se rompe algo a propósito y los tests tienen que fallar.
  - **Hecho:** 27 tests en `src/**/*.test.ts(x)`, con ayudantes en `src/test/`. Fallan con cada una de estas seis roturas: el mensaje del backend, la excepción del login en el 401, la comprobación de rol, el filtro «Abiertas» en la URL, el cuerpo de reabrir y la llamada de quitar asignación. La redirección al login pasa por `loginRedirect` (en `client.ts`) para poder espiarla, porque jsdom no navega. Hace lo mismo que antes. Comprobado en el navegador: con un token falso, el backend real responde 401 y el portal borra el token y vuelve a `/login`.

- [ ] **T4 · Tests unitarios de las acciones de administración** — *Opcional*
  - Las acciones de estadísticas (exportar PDF, filtros), usuarios (activar, eliminar, invitar, dar de baja un municipio), mapa y purga solo se prueban con las capturas de T3, que comprueban cómo se ve cada página, no lo que hace cada botón.
  - **Arreglo:** tests con MSW como los del listado y el detalle: qué petición sale al pulsar cada botón y qué se muestra si el backend falla.

- [x] **T3 · Tests de capturas de las páginas** — *Base* — `b9fb239`
  - **Arreglo:** Playwright con el backend simulado (MSW) y datos fijos: una captura de referencia de cada página y de sus diálogos, comparada píxel a píxel en cada pasada, como M2 en la app. Google Maps se sustituye por un recuadro fijo.
  - Las referencias se graban en el mismo sistema operativo que el CI, porque los navegadores no dibujan igual en Windows y en Linux (lo mismo que pasó en M1 de la app).
  - **Para qué:** demostrar que C1–C4 no cambian nada visible.
  - **Hecho:**
    - 26 capturas: cada página, sus pestañas y sus diálogos, como superadministrador y como administrador municipal.
    - El backend se simula con `page.route` de Playwright en lugar de MSW: hace lo mismo sin meter un service worker en la web. Datos fijos en `e2e/backend.ts`.
    - Hora fija, Open Sans servida desde archivos locales (`@fontsource/open-sans`) y cualquier otra petición externa cortada.
    - Google Maps es un objeto de mentira que deja el recuadro vacío.
    - Las páginas que se desplazan dentro de su propio contenedor se capturan enteras, agrandando la ventana.
    - Job `screens` del CI en `windows-latest`, que sube las diferencias si falla.
    - Mover un píxel el relleno de los botones hace fallar las 18 pruebas, y dos pasadas seguidas salen idénticas.

## S. Seguridad

- [x] **S1 · Cabeceras de seguridad** — *Media* — `de9950c`
  - **Problema:** `serve` sirve la web sin cabeceras de seguridad. Otra página puede incrustar el portal en un `iframe` y engañar a un administrador para que pulse un botón (por ejemplo, «Eliminar»).
  - **Arreglo:** un `public/serve.json`, que Vite copia a `dist/` y `serve` lee, con:
    - `X-Frame-Options: DENY`
    - `X-Content-Type-Options: nosniff`
    - `Referrer-Policy: strict-origin-when-cross-origin`
    - una `Permissions-Policy` restrictiva.
  - **No cambia** nada visible. La política de contenido (CSP) va aparte, en D3.
  - **Hecho:** `public/serve.json` con las cuatro cabeceras. La `Permissions-Policy` bloquea cámara, micrófono, ubicación, pagos y USB, y deja `fullscreen=(self)` para el botón de pantalla completa de Google Maps. Comprobado con `serve -s dist`: las cabeceras salen en todas las rutas y la SPA sigue respondiendo. `firebase.json` lleva las mismas, y un test comprueba que no se separen.

- [x] **S3 · Vulnerabilidades de las dependencias** — *Alta* — `66a11ae`
  - **Problema:** `npm audit` daba 11 avisos (2 críticos, 8 altos) en dependencias que ya estaban: `axios`, `react-router`, `serve` (`compression`), `cross-spawn`, `fast-uri` y `follow-redirects`, entre otras.
  - **Hecho:** `npm audit fix`, sin `--force`, los resuelve todos. Solo suben versiones de parche y menores (`axios` 1.22.0, `react-router` 7.18.8, `serve` 14.2.8, `vite` 8.4.4). El CI ejecuta `npm audit --audit-level=high`, que antes fallaba.

- [x] **S2 · Restos de la sesión al caducar** — *Baja* — `cf75ceb`
  - **Problema:** al recibir un 401, el interceptor ([client.ts:32](src/api/client.ts:32)) borra el token, pero deja en `localStorage` los datos del usuario (`urvium_portal_user`: nombre, email, rol y municipio).
  - **Arreglo:** borrar los dos, igual que hace `logout()`. Se ve lo mismo: se vuelve al login.
  - **Hecho:** el interceptor borra el token y el usuario. `USER_STORAGE_KEY` pasa a `client.ts`, junto a `TOKEN_STORAGE_KEY`. El test del 401 lo comprueba y fallaba antes.

## R. Rendimiento

- [x] **R1 · Nombres de municipios con una sola caché** — *Media* — `28c807b`
  - **Problema:**
    - El listado ([IncidentsListPage.tsx:84](src/pages/IncidentsListPage.tsx:84)), las estadísticas, los usuarios y los municipios cliente copian la misma lógica: por cada provincia, pedir sus municipios con `limit=10000` para traducir los códigos INE.
    - La caché vive dentro de cada página, así que al volver del detalle al listado se piden otra vez los mismos datos.
  - **Arreglo:** un único hook `useMunicipalityNames`, con una caché compartida por toda la sesión del navegador. Las peticiones son las mismas, pero cada provincia se pide una sola vez.
  - **Hecho:** `src/hooks/useMunicipalityNames.ts`, usado por las cuatro páginas. Si una provincia falla, la vuelve a pedir la siguiente página que la necesite. Los tests comprueban que, al volver al listado, no se repiten las peticiones (antes salían dos por provincia).

- [x] **R2 · Caché de los archivos de la web** — *Media* — `ea062b2`
  - **Problema:** los archivos de `assets/` llevan un hash en el nombre y no cambian nunca, pero se sirven sin `Cache-Control`. El navegador vuelve a pedirlos en cada visita.
  - **Arreglo:** en el mismo `serve.json` de S1, `Cache-Control: public, max-age=31536000, immutable` para `assets/` y `no-cache` para `index.html`. Es la configuración que ya tiene `firebase.json`, pero en el servidor que se usa de verdad.
  - **Hecho:** `no-cache` en la regla general de `serve.json` y `immutable` en `assets/**`: en `serve` gana la última regla que coincide. Comprobado con `serve -s dist`: `index.html`, las rutas de la SPA y el favicon salen con `no-cache`, los archivos de `assets/` con `immutable`, y todos con las cabeceras de seguridad.

- [x] **R3 · Fotos sin descargar dos veces** — *Baja* — `1cf3326`
  - `AuthenticatedImage` descarga la foto con axios cada vez que se monta.
  - Con la tarea R3 del backend (`Cache-Control` en `/uploads`), el navegador ya la reutiliza sin tocar nada aquí. Esta tarea solo comprueba que es así y corrige el comentario obsoleto, que habla de `loadBitmapWithAuth` en Android, cuando la app ya usa Coil (C1 de la app).
  - **Hecho:** el backend responde a las fotos con `Cache-Control: private, max-age=31536000, immutable` (`PHOTO_CACHE_CONTROL` en `Application.kt`), y la caché HTTP del navegador también sirve a las peticiones de axios. Comentario corregido. No cambia código, así que no lleva test. Falta verlo en el navegador con una sesión real (ver «Pendiente»).

## C. Código y mantenimiento

- [x] **C1 · Dividir las páginas largas** — *Refactor* — `dcc8dc2`
  - `UsersPage.tsx` (676 líneas), `StatisticsPage.tsx` (656) e `IncidentDetailPage.tsx` (487) mezclan carga de datos, diálogos y tablas.
  - **Arreglo:** sacar sus piezas a componentes sin estado, con los mismos elementos y clases y en el mismo orden, como M3 en la app. Las capturas de T3 tienen que salir idénticas.
  - **Hecho:**
    - Cada página guarda su estado y sus acciones. Sus piezas pasan a `users/`, `statistics/` e `incidentDetail/`:
      - Los gráficos, las tarjetas, los filtros activos y los diálogos de borrado, ahora sin estado.
      - Los paneles que ya tenían estado propio (tabla de usuarios, invitaciones, baja de municipio, asignación) se mueven tal cual.
    - Las páginas bajan de 670, 634 y 505 líneas a 49, 307 y 164.
    - Las 26 capturas salen idénticas y `lint` sigue con 12 avisos.
    - Un test impide que un archivo de `src/pages` pase de 350 líneas. Antes fallaba.

- [x] **C2 · Estilos escritos dentro del código** — *Baja* — `0f56349`
  - La leyenda del mapa ([IncidentsMapPage.tsx:117](src/pages/IncidentsMapPage.tsx:117)) lleva los colores y tamaños dentro de `style={...}`.
  - **Arreglo:** pasarlos a clases de `index.css` con exactamente los mismos valores.
  - **Hecho:** clases `map-legend*` en `index.css`. La captura del mapa no cambia, y un test impide que vuelvan los estilos dentro del código del mapa. Antes fallaba.

- [x] **C3 · Restos** — *Baja* — `c1cfb47`
  - **Borrar lo que no se usa:** el logo antiguo, `src/assets/vite.svg`, `public/icons.svg` y la carpeta del portal antiguo, que solo tiene un `README` con el dominio antiguo `api.urvium.app`. Su contenido útil pasa al `README.md` de la raíz, que hoy solo tiene un título.
  - **Firebase:** `firebase.json`, `.firebaserc.example` y el workflow de Firebase solo tienen sentido si algún día se despliega allí. Se borran o se dejan documentados como alternativa (tú decides). **Recomendación (17/12):** conservarlos y documentarlos, porque la migración a Google Cloud con el primer cliente puede llevar la web a Firebase Hosting. El workflow sí lo sustituye T1.
  - **Hecho:** borrados los cuatro restos. El `README.md` de la raíz explica el stack, los scripts, el CI, el despliegue en Railway y Firebase Hosting como destino previsto. Pablo decidió conservar Firebase. Un test impide que vuelvan los restos o el dominio antiguo.

- [x] **C4 · Peticiones que no se cancelan** — *Baja* — `7ccc3f5`
  - El detalle ([IncidentDetailPage.tsx](src/pages/IncidentDetailPage.tsx)) y las recargas de usuarios e invitaciones no descartan la respuesta si se cambia de página antes de que llegue. Pasa poco, pero puede pintar datos de la incidencia anterior.
  - **Arreglo:** la misma bandera `cancelled` (o un `AbortController`) que ya usan el listado y las estadísticas.
  - **Hecho:**
    - El detalle y su lista de operarios usan la bandera `cancelled`.
    - Las recargas de usuarios e invitaciones, que también se lanzan tras cada acción, usan `useLatestRequest`: solo la última petición, con la página montada, toca el estado.
    - Un test abre una incidencia lenta, pasa a otra y comprueba que la primera no la pisa. Antes fallaba.
    - `lint` sigue con 12 avisos, los mismos que en `main`.

- [ ] **C5 · Estilos en línea que quedan** — *Opcional*
  - Quedan cuatro estilos fijos escritos dentro del código: `display: 'contents'` en los dos formularios de [ForgotPasswordPage.tsx](src/pages/ForgotPasswordPage.tsx) y `alignSelf: 'center'` en los dos enlaces de [LoginPage.tsx](src/pages/LoginPage.tsx).
  - Los dos de [StatisticsCharts.tsx](src/pages/statistics/StatisticsCharts.tsx) (el ancho de cada barra y el color de cada estado) dependen de los datos y están bien dentro del código.
  - **Arreglo:** pasar los cuatro fijos a clases de `index.css`, como en C2. Las capturas tienen que salir idénticas.

- [ ] **C6 · Avisos de lint** — *Opcional*
  - `npm run lint` da 12 avisos desde antes del roadmap:
    - 11 de `set-state-in-effect` (un `setLoading(true)` al empezar cada carga dentro de un `useEffect`);
    - 1 de `only-export-components` en `AuthContext.tsx`.
  - No son fallos, y el CI no los trata como errores.
  - **Arreglo:**
    - para `set-state-in-effect`, derivar el estado de carga de la propia petición, por ejemplo con un hook común de carga;
    - para `only-export-components`, sacar `useAuth` a su propio archivo.
    - Las capturas tienen que salir idénticas y `lint` en 0 avisos. Después se puede pedir `--deny-warnings` en el CI.

## H. Build

- [x] **H1 · Versiones y metadatos** — *Base* — `ce37296`
  - Alinear Node en `.nvmrc` (22), `engines` (>=20.19) y el CI.
  - Darle a `package.json` la versión real del portal (hoy `0.0.0`).
  - **Hecho:** versión `1.1.0` en `package.json` y `package-lock.json`. El CI lee `.nvmrc` (22), que cumple `engines`. `engines` se dejó para H2, porque Railway decide con él la versión de Node. Un test comprueba las tres cosas.

- [x] **H2 · Node 22 en Railway** — *Media* — `5962982`
  - **Problema:** Nixpacks elige la versión de Node con `engines` (`>=20.19.0`), así que Railway podía construir con Node 20, que no tiene soporte desde abril de 2026.
  - **Hecho:** `engines` pasa a `>=22.12.0`, el mínimo de la rama 22 que admite Vite 8. Un test lo comprueba. Falta ver tras fusionar que el despliegue sale bien.

---

## D. Requieren decisión ⚠️ (cambian algo que se puede notar)

- [x] **D1 · Idioma de la página** ⚠️ — `2ed0f2c`
  - `index.html` declara `lang="en"`. Chrome ofrece traducir al español una página que ya está en español, y los lectores de pantalla la leen con pronunciación inglesa.
  - **Arreglo:** `lang="es"`.
  - **Se nota:** deja de salir el aviso de traducción.
  - **Hecho:** `lang="es"`, con un test. Las capturas no cambian.

- [x] **D2 · Peticiones que no terminan nunca** ⚠️ — `5d364fc`
  - axios no tiene tiempo de espera. Si el backend se queda colgado, la página muestra «Cargando…» para siempre.
  - **Arreglo propuesto:** un tiempo de espera generoso (por ejemplo, 30 s; más para los PDF). Al pasarlo se ve el mensaje de error que ya existe en cada página.
  - **Se nota:** solo cuando el backend no responde.
  - **Hecho:** 30 s para todas las peticiones (`REQUEST_TIMEOUT_MS`) y 2 minutos para los tres PDF (`PDF_TIMEOUT_MS`). Al pasarlo se ve «No se ha podido conectar…». Los tests comprueban el tiempo de cada petición y antes fallaban.

- [x] **D3 · Política de contenido (CSP)** ⚠️ — `04fa529`
  - El token se guarda en `localStorage`. Si algún día entrara un script ajeno (una dependencia comprometida, por ejemplo), podría leerlo. Una CSP limita qué scripts pueden ejecutarse.
  - **Riesgo:** Google Maps y Google Fonts necesitan sus dominios en la lista. Una CSP mal ajustada rompe el mapa, así que se probaría primero en modo «solo informar» (`Content-Security-Policy-Report-Only`).
  - **Hecho (solo informar):**
    - `serve.json` y `firebase.json` envían la política. Permite scripts del portal y de Google Maps, nunca en línea; la API, las fotos `blob:` y Google Fonts. Nadie puede incrustar el portal.
    - Las capturas se sirven ahora con `serve` y fallan si una página da un aviso de la CSP. Al quitar `blob:` de `img-src` fallan las dos capturas con foto.
    - El mapa de verdad no se puede probar sin la clave y la sesión de Pablo: por eso falta D3b.
- [x] **D3b · Activar la CSP** — *Baja* — `39ae656`
  - Cuando Pablo haya recorrido el portal sin avisos en la consola, cambiar `Content-Security-Policy-Report-Only` por `Content-Security-Policy` en `serve.json` y `firebase.json`.
  - **Hecho:** Pablo no vio avisos el 17/12. La cabecera ya bloquea. El test exige la versión que bloquea y antes fallaba. Si se quita `blob:` de `img-src`, fallan las dos capturas con foto.

- [x] **D4 · Cargar cada página solo cuando se abre** ⚠️ — `8d6fba0`
  - Hoy toda la web (incluidas las estadísticas, la purga y la librería del mapa) se descarga al entrar en el login.
  - **Arreglo propuesto:** `React.lazy` por página. El primer acceso es más rápido.
  - **Se nota:** la primera vez que se abre cada página puede verse un instante en blanco mientras llega su parte.
  - **Hecho:** todas las páginas menos el login con `React.lazy`. El paquete inicial baja de 141 KB a 98 KB comprimidos; el mapa (32 KB) solo se baja al abrirlo. Dentro del portal el menú se queda mientras llega la página. Un test impide volver a importar las páginas directamente; antes fallaba.

---

## Fuera de alcance (cambian lo que ve o hace el usuario)

- En el detalle, «Creada por» y «Resuelta por» muestran el id interno del usuario y «Municipio» solo el código INE. Mostrar nombres cambia lo que se ve, y para el creador también necesitaría un dato que el backend no envía.
- El mapa usa `google.maps.Marker`, que Google ha declarado obsoleto (sigue funcionando). Pasar a `AdvancedMarkerElement` cambia el aspecto de los marcadores y exige un Map ID; conviene hacerlo antes de que Google lo retire.
- El mapa muestra vacío, sin aviso, si falla la carga de incidencias.
- Agrupar los marcadores del mapa.
- Mover el token a una cookie `HttpOnly`: es más seguro, pero cambia el inicio de sesión y necesita cambios en el backend.

---

## Registro de cambios

| Fecha | Tarea | Commit | Notas |
|---|---|---|---|
| 2026-12-16 | Roadmap creado | — | Revisión completa del portal (API, sesión, páginas, build y despliegue) tras terminar la fase 6 de la app. |
| 2026-12-17 | Estado y cómo retomar | — | Forma de trabajar, contexto del backend (D2, D5) y de la migración a Google Cloud, y nuevo orden por el saldo de uso: T3 pasa a después del 22/12. |
| 2026-12-17 | T1 | `1f45c53` | Workflow de CI (build, lint y, desde T2, tests) con el Node de `.nvmrc`. Sustituye al de Firebase. |
| 2026-12-17 | T2 | `0084544` | Vitest, Testing Library y MSW: 27 tests. `loginRedirect` para poder probar el 401. |
| 2026-12-17 | H1 | `ce37296` | Versión 1.1.0. `engines` queda pendiente de decidir por Railway. |
| 2026-12-17 | Fase 1 fusionada | `5bd4634` | PR #1, CI en verde y desplegado en Railway. |
| 2026-12-17 | S1 | `de9950c` | Cabeceras de seguridad en `serve.json`, y las mismas en `firebase.json`. |
| 2026-12-17 | R1 | `28c807b` | `useMunicipalityNames`: cada provincia se pide una vez por sesión. |
| 2026-12-17 | C3 | `c1cfb47` | Restos borrados y `README` nuevo. Firebase se conserva (decisión de Pablo). |
| 2026-12-17 | H2 | `5962982` | `engines` a `>=22.12.0` para que Railway construya con Node 22 (decisión de Pablo). |
| 2026-12-17 | S3 | `66a11ae` | `npm audit fix`: 0 vulnerabilidades. El CI ejecuta `npm audit` (decisión de Pablo). |
| 2026-12-17 | Fase 2 fusionada | `58391d4` | PR #2, CI en verde y desplegado. Cabeceras de S1 comprobadas en `www.urvium.es`. |
| 2026-12-17 | S2 | `cf75ceb` | El 401 borra también el usuario guardado. |
| 2026-12-17 | R2 | `ea062b2` | `immutable` para `assets/` y `no-cache` para el resto, en `serve.json`. |
| 2026-12-17 | R3 | `1cf3326` | Solo comentario: el backend ya da `Cache-Control` a las fotos. |
| 2026-12-17 | C4 | `7ccc3f5` | Detalle con `cancelled`, y `useLatestRequest` en usuarios e invitaciones. |
| 2026-12-17 | Fase 3 fusionada | `8f237fc` | PR #3, CI en verde y desplegado. `Cache-Control` comprobado en `www.urvium.es`. |
| 2026-12-17 | T3 | `b9fb239` | 26 capturas con Playwright y job del CI en Windows. |
| 2026-12-17 | C2 | `0f56349` | Leyenda del mapa con clases de `index.css`. |
| 2026-12-17 | C1 | `dcc8dc2` | Usuarios, estadísticas y detalle divididos en piezas; capturas idénticas. |
| 2026-12-17 | Fase 4 fusionada | `ca51511` | PR #4, CI en verde (capturas en Windows incluidas) y desplegado. |
| 2026-12-17 | D1 | `2ed0f2c` | `lang="es"`. |
| 2026-12-17 | D2 | `5d364fc`, `94d413c` | 30 s por petición, 2 minutos los PDF. El segundo commit arregla el test en el Node 22 del CI. |
| 2026-12-17 | D3 | `04fa529` | CSP en modo solo informar; las capturas avisan si se incumple. |
| 2026-12-17 | D4 | `8d6fba0` | Páginas con `React.lazy`: 141 → 98 KB al entrar. |
| 2026-12-17 | Fase 5 fusionada | `88956a4` | PR #5, CI en verde y desplegado. `lang="es"`, CSP en modo informe y carga por página comprobados en `www.urvium.es`. |
| 2026-12-17 | D3b | `39ae656` | CSP activada tras comprobarla Pablo sin avisos. |
| 2026-12-17 | Fase 6 fusionada | `771f4f1` | PR #6, CI en verde y desplegado. CSP activa en `www.urvium.es` y login sin avisos. |
| 2026-12-17 | Roadmap | — | Pendientes de Pablo reunidos en un solo sitio. Nuevas tareas opcionales T4, C5 y C6. |
| 2026-12-17 | Incidente CSP | `b30c3d2` | El portal no conectaba: `VITE_API_BASE_URL` de Railway seguía en el dominio antiguo. Variable cambiada a `api.urvium.es` y build que falla si la API no está en la CSP. |
| 2026-12-17 | Nombre antiguo fuera | — | Ningún archivo del portal nombra ya la marca antigua; un test lo comprueba. La dirección de Railway de la web pasa a una con «urvium». |
