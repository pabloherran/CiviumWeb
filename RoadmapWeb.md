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

## Estado y cómo retomar (17/12/2026)

**Hecho:** la fase 1 sin T3 (T1, T2 y H1), en la rama `fase-1-base`, que aún no está subida. Lleva también los dos commits del roadmap (`2c16a36` y `192651f`), que solo estaban en el PC de Pablo.

- Node 26 instalado en el PC de Pablo con winget el 17/12. El CI y `.nvmrc` siguen en 22.
- `npm test` ejecuta Vitest. El backend se simula con MSW y la página de los tests vive en el origen de la API (`vitest.config.ts`) para que jsdom no haga la petición previa de CORS.

**Pendiente de la fase 1:**

- Subir la rama y abrir el PR cuando Pablo lo diga, y comprobar en el CI que T1 sale en verde.

**Siguiente:** la fase 2 (S1, R1 y C3), en otra rama y otro PR.

**Para decidir:**

- Railway construye con Nixpacks, que toma la versión de Node de `engines` (`>=20.19.0`), así que probablemente despliega con Node 20, que ya no tiene soporte. Para pasarlo a 22 basta con `engines: ">=22.12.0"`, pero cambia el entorno del despliegue y hay que comprobar que sale bien.
- `npm audit` avisa de vulnerabilidades altas y una crítica en dependencias que ya estaban, entre ellas `axios` y las de `serve`. Merece una tarea propia.

**Saldo de uso:** a Pablo le queda poco saldo esta semana; se restablece el martes 22/12/2026 a las 12:00. Para gastar menos, el trabajo va **en este orden y con un PR por fase**, no uno por tarea:

1. T1 (CI), T2 (tests unitarios) y H1. Sin esto, la web no tiene red de seguridad.
2. S1 (cabeceras de seguridad), R1 (caché de municipios) y C3 (restos). Son baratas y se notan.
3. R2, R3, S2 y C4.
4. Después del martes: T3 (capturas), C1 (dividir páginas), C2 y las decisiones D1–D4.

Si el saldo se acaba a mitad, se para al terminar una tarea, con su commit hecho y este apartado al día.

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

## Valoración actual: 6,5/10 (17/12/2026)

**Lo que está bien:**

- Es pequeña y legible: unas 4.000 líneas de TypeScript sin dependencias innecesarias.
- Los errores tienen un único sitio (`getErrorMessage`) y nunca se enseña un código HTTP en crudo.
- Los filtros viven en la URL y la sesión caducada (401) se gestiona en un solo interceptor.
- Las fotos se cargan con el token, sin exponerlas.
- Las peticiones obsoletas se descartan con una bandera `cancelled` en casi todas las páginas.

**Lo que la baja:**

1. **Pocos tests.** Desde la fase 1 hay CI y 31 tests unitarios de la sesión, los errores, los filtros y las acciones del detalle, pero no hay tests de capturas (T3) y el resto de páginas no se prueba.
2. **La misma lógica copiada cuatro veces**: la descarga de los nombres de municipios por provincia (W-R1). Además, cada vez que se entra en una página se vuelven a pedir los mismos cientos de municipios.
3. **Sin cabeceras de seguridad ni de caché** en el servidor que sirve la web (`serve`). El portal se puede incrustar en otra web y los archivos se descargan de nuevo en cada visita.
4. **Restos**: componentes y archivos que no se usan, un `README` con el dominio antiguo, `lang="en"` en una web en español y configuración de Firebase sin usar.

---

## Orden de ejecución propuesto

| Fase | Objetivo | Tareas |
|---|---|---|
| 1. Base | Poder cambiar con seguridad | T1, T2, H1 |
| 2. Seguridad y rendimiento | Proteger el portal y cargar antes | S1, R1, C3 |
| 3. Lo que queda de lo barato | Cerrar los detalles | R2, R3, S2, C4 |
| 4. Después del 22/12 | Capturas y refactor | T3, C1, C2 |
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

- [ ] **T3 · Tests de capturas de las páginas** — *Base*
  - **Arreglo:** Playwright con el backend simulado (MSW) y datos fijos: una captura de referencia de cada página y de sus diálogos, comparada píxel a píxel en cada pasada, como M2 en la app. Google Maps se sustituye por un recuadro fijo.
  - Las referencias se graban en el mismo sistema operativo que el CI, porque los navegadores no dibujan igual en Windows y en Linux (lo mismo que pasó en M1 de la app).
  - **Para qué:** demostrar que C1–C4 no cambian nada visible.

## S. Seguridad

- [ ] **S1 · Cabeceras de seguridad** — *Media*
  - **Problema:** `serve` sirve la web sin cabeceras de seguridad. Otra página puede incrustar el portal en un `iframe` y engañar a un administrador para que pulse un botón (por ejemplo, «Eliminar»).
  - **Arreglo:** un `public/serve.json`, que Vite copia a `dist/` y `serve` lee, con:
    - `X-Frame-Options: DENY`
    - `X-Content-Type-Options: nosniff`
    - `Referrer-Policy: strict-origin-when-cross-origin`
    - una `Permissions-Policy` restrictiva.
  - **No cambia** nada visible. La política de contenido (CSP) va aparte, en D3.

- [ ] **S2 · Restos de la sesión al caducar** — *Baja*
  - **Problema:** al recibir un 401, el interceptor ([client.ts:32](src/api/client.ts:32)) borra el token, pero deja en `localStorage` los datos del usuario (`urvium_portal_user`: nombre, email, rol y municipio).
  - **Arreglo:** borrar los dos, igual que hace `logout()`. Se ve lo mismo: se vuelve al login.

## R. Rendimiento

- [ ] **R1 · Nombres de municipios con una sola caché** — *Media*
  - **Problema:**
    - El listado ([IncidentsListPage.tsx:84](src/pages/IncidentsListPage.tsx:84)), las estadísticas, los usuarios y los municipios cliente copian la misma lógica: por cada provincia, pedir sus municipios con `limit=10000` para traducir los códigos INE.
    - La caché vive dentro de cada página, así que al volver del detalle al listado se piden otra vez los mismos datos.
  - **Arreglo:** un único hook `useMunicipalityNames`, con una caché compartida por toda la sesión del navegador. Las peticiones son las mismas, pero cada provincia se pide una sola vez.

- [ ] **R2 · Caché de los archivos de la web** — *Media*
  - **Problema:** los archivos de `assets/` llevan un hash en el nombre y no cambian nunca, pero se sirven sin `Cache-Control`. El navegador vuelve a pedirlos en cada visita.
  - **Arreglo:** en el mismo `serve.json` de S1, `Cache-Control: public, max-age=31536000, immutable` para `assets/` y `no-cache` para `index.html`. Es la configuración que ya tiene `firebase.json`, pero en el servidor que se usa de verdad.

- [ ] **R3 · Fotos sin descargar dos veces** — *Baja*
  - `AuthenticatedImage` descarga la foto con axios cada vez que se monta.
  - Con la tarea R3 del backend (`Cache-Control` en `/uploads`), el navegador ya la reutiliza sin tocar nada aquí. Esta tarea solo comprueba que es así y corrige el comentario obsoleto, que habla de `loadBitmapWithAuth` en Android, cuando la app ya usa Coil (C1 de la app).

## C. Código y mantenimiento

- [ ] **C1 · Dividir las páginas largas** — *Refactor*
  - `UsersPage.tsx` (676 líneas), `StatisticsPage.tsx` (656) e `IncidentDetailPage.tsx` (487) mezclan carga de datos, diálogos y tablas.
  - **Arreglo:** sacar sus piezas a componentes sin estado, con los mismos elementos y clases y en el mismo orden, como M3 en la app. Las capturas de T3 tienen que salir idénticas.

- [ ] **C2 · Estilos escritos dentro del código** — *Baja*
  - La leyenda del mapa ([IncidentsMapPage.tsx:117](src/pages/IncidentsMapPage.tsx:117)) lleva los colores y tamaños dentro de `style={...}`.
  - **Arreglo:** pasarlos a clases de `index.css` con exactamente los mismos valores.

- [ ] **C3 · Restos** — *Baja*
  - **Borrar lo que no se usa:** `src/components/CiviumLogo.tsx`, `src/assets/vite.svg`, `public/icons.svg` y la carpeta `civium-web-portal/`, que solo tiene un `README` con el dominio antiguo `api.urvium.app`. Su contenido útil pasa al `README.md` de la raíz, que hoy solo tiene un título.
  - **Firebase:** `firebase.json`, `.firebaserc.example` y el workflow de Firebase solo tienen sentido si algún día se despliega allí. Se borran o se dejan documentados como alternativa (tú decides). **Recomendación (17/12):** conservarlos y documentarlos, porque la migración a Google Cloud con el primer cliente puede llevar la web a Firebase Hosting. El workflow sí lo sustituye T1.

- [ ] **C4 · Peticiones que no se cancelan** — *Baja*
  - El detalle ([IncidentDetailPage.tsx](src/pages/IncidentDetailPage.tsx)) y las recargas de usuarios e invitaciones no descartan la respuesta si se cambia de página antes de que llegue. Pasa poco, pero puede pintar datos de la incidencia anterior.
  - **Arreglo:** la misma bandera `cancelled` (o un `AbortController`) que ya usan el listado y las estadísticas.

## H. Build

- [x] **H1 · Versiones y metadatos** — *Base* — `ce37296`
  - Alinear Node en `.nvmrc` (22), `engines` (>=20.19) y el CI.
  - Darle a `package.json` la versión real del portal (hoy `0.0.0`).
  - **Hecho:** versión `1.1.0` en `package.json` y `package-lock.json`. El CI lee `.nvmrc` (22), que cumple `engines`. `engines` no se toca porque Railway decide con él la versión de Node (ver «Para decidir»). Un test comprueba las tres cosas.

---

## D. Requieren decisión ⚠️ (cambian algo que se puede notar)

- [ ] **D1 · Idioma de la página** ⚠️
  - `index.html` declara `lang="en"`. Chrome ofrece traducir al español una página que ya está en español, y los lectores de pantalla la leen con pronunciación inglesa.
  - **Arreglo:** `lang="es"`.
  - **Se nota:** deja de salir el aviso de traducción.

- [ ] **D2 · Peticiones que no terminan nunca** ⚠️
  - axios no tiene tiempo de espera. Si el backend se queda colgado, la página muestra «Cargando…» para siempre.
  - **Arreglo propuesto:** un tiempo de espera generoso (por ejemplo, 30 s; más para los PDF). Al pasarlo se ve el mensaje de error que ya existe en cada página.
  - **Se nota:** solo cuando el backend no responde.

- [ ] **D3 · Política de contenido (CSP)** ⚠️
  - El token se guarda en `localStorage`. Si algún día entrara un script ajeno (una dependencia comprometida, por ejemplo), podría leerlo. Una CSP limita qué scripts pueden ejecutarse.
  - **Riesgo:** Google Maps y Google Fonts necesitan sus dominios en la lista. Una CSP mal ajustada rompe el mapa, así que se probaría primero en modo «solo informar» (`Content-Security-Policy-Report-Only`).

- [ ] **D4 · Cargar cada página solo cuando se abre** ⚠️
  - Hoy toda la web (incluidas las estadísticas, la purga y la librería del mapa) se descarga al entrar en el login.
  - **Arreglo propuesto:** `React.lazy` por página. El primer acceso es más rápido.
  - **Se nota:** la primera vez que se abre cada página puede verse un instante en blanco mientras llega su parte.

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
