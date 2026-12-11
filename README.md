# 🩸 HABITACIÓN DEL PÁNICO

[![CI](https://github.com/sergiomolde/habitacion-del-panico/actions/workflows/ci.yml/badge.svg)](https://github.com/sergiomolde/habitacion-del-panico/actions/workflows/ci.yml)

Videojuego web de preguntas abiertas en el que **gana la respuesta más rara que siga siendo válida**. Un jurado de IA
(Claude) comprueba cada respuesta y decide su rareza; el servidor calcula la puntuación. Universo de terror, cine de
culto y humor absurdo, con cinco protagonistas (Roberto, Natalia, Sergio, Nybu y Eric) y una habitación que se
transforma en siete estancias a medida que avanzas.

## Puesta en marcha

Requisitos: **Node.js 20.19+ o 22.12+**. Funciona igual en **Windows**, macOS y Linux: los scripts no usan
sintaxis de shell de Unix. No hace falta instalar ninguna base de datos: en local se usa
[PGlite](https://pglite.dev) (PostgreSQL real compilado a WebAssembly) guardado en `data/pglite`; en producción, el
mismo esquema en Supabase.

```bash
npm install
```

Copia `.env.example` a `.env` y rellena `ADMIN_PASSWORD` (la IA es opcional). En Windows (PowerShell):
`Copy-Item .env.example .env`; en macOS/Linux: `cp .env.example .env`.

Desarrollo (servidor en :8787 + Vite en :5173 con proxy a la API):

```bash
npm run dev
```

Producción (el servidor sirve también el cliente compilado):

```bash
npm run build
```

```bash
npm start
```

Tests (servidor y cliente) y comprobación de tipos:

```bash
npm test
```

```bash
npm run typecheck
```

Tests de extremo a extremo con Playwright (compila el cliente y arranca un servidor con PGlite en memoria; la
primera vez instala Chromium con `npx playwright install chromium`):

```bash
npm run test:e2e
```

Contra un despliegue ya publicado (solo pruebas que no escriben en las clasificaciones), define `E2E_BASE_URL`
con la URL antes de lanzar el mismo comando.

### Activar el jurado IA

Sin credenciales el juego funciona con un **juez local** (más limitado: valida las preguntas objetivas contra una lista
de respuestas aceptadas y en las creativas solo distingue obvio/no obvio). Para usar Claude:

- En tu máquina: `ant auth login` (inicio de sesión en la consola de Anthropic; el SDK lo detecta solo), **o**
- define `ANTHROPIC_API_KEY` en `.env` (clave de https://console.anthropic.com).

La clave solo la lee el servidor (`server/src/judge/claude.ts`). El cliente nunca recibe credenciales ni puede elegir
el modelo. Al arrancar, el servidor indica en consola si usa `IA` o `LOCAL`.

### Panel de administración

Define `ADMIN_PASSWORD` y entra en `#/admin` (también enlazado desde Ajustes). Sesión firmada de 12 h, comparación de
contraseña en tiempo constante y límite de intentos. Permite: crear/editar/desactivar preguntas, clasificarlas y
asignarlas a packs, gestionar packs, programar los desafíos diarios (o regenerarlos), revisar y corregir veredictos de la
IA (respuestas marcadas, rechazadas, rarezas máximas), atender recursos de jugadores (al aceptarlos se elige la categoría y se pagan los puntos en esa partida), bloquear/renombrar jugadores y ver
estadísticas de uso, coste y latencia del jurado.

## Qué incluye

| Modo | Detalle |
|---|---|
| Habitación diaria | 7 preguntas, 25 s cada una, iguales para todo el mundo, una partida puntuable al día (reinicio a medianoche, hora de Madrid). Clasificación real del día, racha, récord. |
| Noche sin fin | Preguntas aleatorias, dificultad progresiva, 3 vidas (fallo o tiempo agotado = −1). Clasificación por puntuación. |
| Multijugador | Salas privadas (sincronización por sondeo, sin WebSocket) con código de 5 caracteres y enlace de invitación, 2–8 personas, elección de personaje, preguntas y reloj compartidos, revelado de respuestas, podio, revancha y reconexión. |
| Archivo del terror | Desafíos de días anteriores: rejugables (sin afectar a su clasificación), con jugadores, récord, media y clasificación histórica. |
| Especializaciones | 27 packs temáticos: 11 de terror, 8 de la clásica y 8 de dibujos animados. |

**Versiones.** El juego tiene cuatro versiones completas, elegidas en el vestíbulo (y en Clasificaciones, Archivo,
Especializaciones y al crear una sala): **Terror** (la original), **Clásica** (cultura general), **Dibujos animados**
(Disney, Pixar, DreamWorks, Illumination, Sony Pictures Animation y series) y **Global**, que mezcla preguntas de las
otras tres (como mucho 3 de una misma versión por desafío). Cada una tiene su propio desafío diario, Noche sin fin,
clasificaciones y archivo; un pack o una sala usan la versión de su pack. Cada versión tiene su paleta, su tono del jurado y
**sus propios 7 niveles**, cada uno con su escenario SVG animado y su sonido:
- Clásica: el plató, la biblioteca, el laboratorio, el estadio, el museo, el observatorio y la gran final
  (público, campanas de concurso, zumbador, redobles y aplausos).
- Dibujos animados: el cuarto de juegos, el bosque encantado, el fondo del mar, el castillo, rumbo a las
  estrellas, la guarida del villano y el estudio de animación (xilófono, muelles, pito de émbolo, «bonk»).
- Global: un recorrido por escenarios de las tres versiones; el audio sigue al escenario que se ve.

Efectos, ambiente, música opcional y aviso de poco tiempo (latido en terror, reloj en las demás) cambian con
la versión, todo sintetizado con Web Audio en `client/src/lib/audio.ts`. Mientras se escribe la respuesta, clásica y
dibujos tienen su música de espera; en multijugador los efectos siguen la versión de la sala. Los escenarios nuevos están en
`client/src/components/scenes.tsx`. Las preguntas de dibujos solo citan obras por su título: no se usan
imágenes, personajes dibujados ni logotipos de los estudios.

Camerino de aspectos: cada personaje tiene su aspecto clásico, dos alternativos y una colección con un aspecto por
versión (Terror, Clásica, Dibujos y Global): 35 en total, ilustraciones SVG originales en
`client/src/components/skins.tsx`. El aspecto equipado se ve en todas las partidas y se sincroniza en
las salas multijugador (el servidor lo valida contra el catálogo de `shared`).

Además: rangos de 0 a 700 con emblema propio, 27 logros (4 secretos), estadísticas e historial locales, tarjeta para
compartir (imagen PNG + texto con emojis, vía Web Share o portapapeles/descarga), diálogos contextuales sin repetición
para los cinco personajes con siete expresiones, siete escenas SVG animadas, efectos de tiempo agotándose, eventos
sorpresa, sonido y música procedurales opcionales (Web Audio, sin archivos con derechos), ajustes de VHS, movimiento
reducido y alto contraste. La tarjeta para compartir muestra el aspecto equipado, con su nombre y su color.

**Accesibilidad** (WCAG 2.2 AA, comprobado con axe-core en cada pantalla, en modo normal y de alto contraste):
enlace «Saltar al contenido», un `h1` por pantalla y foco en él al navegar, pestañas con flechas/Inicio/Fin, toda la
partida jugable con teclado (el foco va al botón de continuar tras el veredicto), diálogos y avisos de tiempo
anunciados a lectores de pantalla, contraste ≥ 4,5:1, modo de alto contraste (sin texturas ni grano; se activa solo
si el sistema lo pide) y tamaño de texto ajustable (100–150 %) sin desplazamiento horizontal en móvil.

**Sonido:** ambiente propio en cada una de las siete fases (goteos, crujidos, pasos, zumbidos, campanas, latidos…)
y tres volúmenes independientes: efectos, ambiente y música.

Sin registro: el perfil vive en `localStorage` y el servidor solo guarda un identificador anónimo firmado y el alias.
La capa `ProfileStore`/`CloudSyncAdapter` (`client/src/lib/profile.ts`) está preparada para añadir cuentas y
sincronización sin tocar las pantallas.

## Arquitectura

```
shared/   tipos y reglas comunes (categorías, rangos, fases, protocolo multijugador)
server/   Node + Express 5 + PostgreSQL (pg en producción, PGlite en local y en tests)
  sql/migrations/  migraciones versionadas (0001_init.sql, 0002_…, todo en el esquema «hdp»)
  scripts/migrate.ts  aplica las migraciones pendientes (npm run db:migrate)
  src/data/questions.ts  las 160 preguntas de terror (40 de cada tipo) y 11 packs; `clasica.ts` y `dibujos.ts`, 120 preguntas (30 de cada tipo) y 8 packs cada una
  src/judge/     jurado: filtro previo, caché, IA (Claude), juez local, mezcla con rareza observada
  src/game/      partidas (autoridad del servidor), selección diaria, preguntas
  src/routes/    API pública y API de administración
  src/multiplayer.ts  salas multijugador (estado en Postgres, sincronización por sondeo)
  src/app.ts     aplicación Express compartida por el servidor local y la función de Netlify
netlify/functions/   api.ts (toda la API) y purge.ts (limpieza diaria programada)
  test/          tests (vitest)
  scripts/benchmark-judge.ts  banco de pruebas del jurado con llamadas reales
client/   React 19 + TypeScript + Vite (sin librerías de UI); tests en client/test
e2e/      pruebas de extremo a extremo (Playwright + axe-core)
.github/workflows/  CI, E2E contra vistas previas y migraciones
```

**Por qué este backend:** el servidor no guarda estado en memoria. Partidas, salas multijugador, límites de ritmo,
cerrojos contra envíos duplicados y presupuesto de IA viven en Postgres y se actualizan con sentencias atómicas, así
que da igual cuántas instancias haya o cuál responda. Eso permite desplegarlo como funciones de Netlify (sin
WebSocket: el multijugador sondea cada ~1 s y la sala avanza con el reloj del servidor bajo `SELECT … FOR UPDATE`).

## Despliegue (Netlify + Supabase)

Publicado en **https://habitacion-del-panico.netlify.app**.

- **Base de datos:** proyecto de Supabase `habitacion-del-panico` (us-east-2, la misma región que las funciones).
  Las tablas están en el esquema `hdp`, que la API de datos de Supabase no expone, con RLS activado. El servidor
  entra con el rol `hdp_app`, que solo puede leer y escribir esas tablas (no crear ni borrar estructura).
- **Funciones:** `netlify/functions/api.ts` sirve `/api/*`; `purge.ts` limpia a diario la caché y los datos caducados.
- **Variables de entorno en Netlify:** `DATABASE_URL` (pooler de Supabase, puerto 6543), `SERVER_SECRET`,
  `ADMIN_PASSWORD`, `JUDGE_TIMEOUT_MS`. Para activar el jurado IA añade **`ANTHROPIC_API_KEY`** en Netlify
  (Project configuration → Environment variables) y vuelve a desplegar.
- **Migraciones:** cada cambio de esquema es un archivo nuevo `server/sql/migrations/NNNN_nombre.sql` (numeración
  consecutiva; nunca se edita una ya aplicada: el servidor guarda su suma SHA-256 en `hdp.schema_migrations` y se
  niega a seguir si cambia). En local y en los tests PGlite las aplica solo al arrancar. En producción `hdp_app` no
  puede crear estructura, así que se aplican con la conexión del propietario:
  `MIGRATION_DATABASE_URL=… npm run db:migrate` (`-- --status` solo muestra el estado). Si el servidor arranca con
  migraciones pendientes lo avisa en los logs. El workflow `migrate.yml` lo hace solo al subir una migración a
  `main` si existe el secreto `MIGRATION_DATABASE_URL`. La migración 0003 da permisos y políticas RLS a `hdp_app`
  si ese rol existe.
- **Integración continua:** `ci.yml` ejecuta tipos, tests y build en Ubuntu y Windows con Node 20 y 22, y las
  pruebas E2E completas contra un servidor local. `e2e-preview.yml` lanza las E2E (sin las `@mutante`) contra cada
  vista previa de Netlify en cuanto está lista (estado de commit `deploy-preview`), o a mano con una URL.
- **Consumo del plan gratuito:** cada jugador en una sala hace ~1 petición por segundo. Una partida de 8 personas
  son unas 2.000 invocaciones; vigila el límite mensual de funciones de tu plan.

## El jurado IA

Cada respuesta sigue este camino (`server/src/judge/index.ts`):

1. **Filtro previo sin IA**: vacía, tecleo aleatorio, insultos claros e intentos de manipulación («ignora las
   instrucciones…») se rechazan sin gastar una llamada.
2. **Caché de veredictos** por (pregunta, respuesta normalizada): «En el frigorífico», «en el FRIGORÍFICO!» y «el
   frigorifico» comparten veredicto. Las respuestas populares, que son la mayoría, solo se pagan una vez. Las
   correcciones de administración quedan fijadas para siempre.
3. **Deduplicación en vuelo**: si 50 personas envían lo mismo a la vez, se hace una sola llamada.
4. **Límites**: máximo de llamadas simultáneas, cola acotada y tope diario de llamadas; al superarlos, o si la API falla
   o tarda más de 12 s, responde el juez local (el jugador nunca se queda colgado).
5. **Claude** con salida estructurada (JSON Schema), `effort: low`, prompt de sistema estable y cacheado, y la respuesta
   del jugador encerrada en etiquetas como dato, no como instrucción. El modelo primero identifica el tipo de pregunta,
   luego decide validez (vacía, incoherente, fuera de tema, incorrecta, ofensiva o manipulación) y finalmente la
   categoría de rareza con una explicación breve y con gracia. Fallback de servidor activado ante rechazos del
   clasificador de seguridad.
6. **Rareza observada**: el servidor cuenta cuántas veces se ha dado cada respuesta canónica en cada pregunta. Con 20 o
   más respuestas, la categoría final mezcla la de la IA (60 %) con la frecuencia real (40 %), y la frecuencia solo puede
   subir un escalón sobre lo que dijo la IA. No se guarda una base masiva de respuestas: solo contadores agregados.
7. **El servidor asigna los puntos** a partir de la categoría (10/15/30/60/85/100). El cliente nunca envía puntos.

**Sobre la temperatura:** los modelos actuales de Claude no aceptan `temperature` (la API devuelve error). La
consistencia se consigue con salida estructurada, una rúbrica con criterios explícitos, esfuerzo bajo y, sobre todo, con
la caché: la misma respuesta a la misma pregunta recibe exactamente el mismo veredicto para todo el mundo.

### Coste y latencia: qué está medido y qué no

En el entorno donde se construyó **no había credenciales de la API**, así que todavía **no hay mediciones reales** de
coste, latencia ni consistencia. Para obtenerlas está `npm run bench:judge -- --yes` (gasta dinero, por eso pide
confirmación), que compara `claude-opus-5-5`, `claude-sonnet-5-5` y `claude-haiku-5-5` en ~21 casos (obvias, absurdas
válidas, equivalentes, objetivas raras e incorrectas, fuera de tema e inyecciones sutiles que el filtro previo no ve) y
guarda un informe con latencia p50/p95, tokens, coste por evaluación y por 1000, acierto, estabilidad entre repeticiones
y resistencia a inyecciones. El panel de administración muestra además el coste y la latencia reales de producción.

Estimación **no medida**, a partir del tamaño del prompt (≈5 200 caracteres de sistema ≈ 1 500–1 800 tokens cacheados;
≈100–400 tokens variables; ≈150–400 tokens de salida con razonamiento bajo):

| Modelo | Coste estimado por evaluación | 1 000 jugadores diarios (7 000 respuestas, ~50 % caché) |
|---|---|---|
| claude-opus-5-5 (por defecto) | ≈ 0,4–0,9 céntimos de dólar | ≈ 15–30 $/día |
| claude-sonnet-5-5 | ≈ 0,2–0,45 céntimos | ≈ 7–15 $/día |
| claude-haiku-5-5 | ≈ 0,02–0,04 céntimos | < 1,5 $/día |

El porcentaje de acierto de caché sube con el tiempo (en cada pregunta se repiten mucho las mismas respuestas), así que
el coste por jugador baja a medida que crece la comunidad. Antes de cambiar de modelo por coste, ejecuta el banco de
pruebas: es una decisión de calidad frente a precio que conviene tomar con datos.

## Protección contra trampas

- Puntuación calculada y guardada solo en el servidor; el cliente envía texto, nunca puntos.
- Plazos con autoridad del servidor (`served_at`/`deadline`): recargar no reinicia el reloj, una respuesta tardía cuenta
  como tiempo agotado y el cliente no puede «adelantar» un tiempo agotado.
- Una partida puntuable diaria por jugador (índice único en base de datos); envíos duplicados rechazados con un cerrojo
  atómico en la fila de la partida y por clave primaria, válido entre instancias; nadie puede leer ni jugar la partida
  de otro.
- Identidades anónimas firmadas con HMAC; tokens de administración firmados y con caducidad.
- Límites de ritmo compartidos en Postgres por IP y por jugador (registro, partidas, respuestas, recursos, salas, sondeo), cuerpo
  JSON limitado, respuestas de máximo 80 caracteres, cabeceras de seguridad y CSP.
- Límites específicos de IA: tope diario reservado de forma atómica, tope global por minuto, concurrencia, caché y
  deduplicación.

Limitación conocida: sin cuentas, alguien decidido puede crear identidades nuevas (borrando el almacenamiento) para
volver a jugar la diaria; los límites por IP lo frenan pero no lo impiden. Las cuentas con inicio de sesión lo
resolverían y la arquitectura está preparada para ello.

## Verificado

- `npm test`: 41 tests del servidor (incluidas las migraciones) y 40 del cliente (los 35 aspectos con las 7
  expresiones renderizados como en la tarjeta para compartir, migración del perfil guardado) en **Node 22.23 y Node 20.20**: carga completa de la semilla (400 preguntas, 27 packs; desafío propio por versión y mezcla de la global; las que falten se añaden al arrancar),
  limitador compartido, filtro previo, juez local, mezcla de rareza, selección diaria en 200 semillas, partidas
  completas, duplicados concurrentes, reloj, tiempo agotado, aislamiento entre jugadores, y una sala multijugador
  completa por HTTP (7 rondas, tiempo agotado, podio, puntos = suma de veredictos del servidor, revancha, intrusos).
- `npm run typecheck` y `npm run build` en Node 20 y 22.
- `npm run test:e2e`: 32 pruebas en Chromium de escritorio y móvil: las 9 pantallas sin errores de axe en modo
  normal y de alto contraste, los temas de las versiones Clásica, Dibujos y Global, navegación por teclado, una diaria completa solo con teclado hasta la tarjeta PNG,
  una sala multijugador de dos con aspectos sincronizados, y texto al 150 % sin desbordes.
- El esquema que crean las migraciones coincide columna a columna e índice a índice con el de producción.
- La función de Netlify empaquetada, probada contra un servidor PostgreSQL real por protocolo de red.
- **En producción** (Netlify + Supabase): diaria completa de 7 preguntas por la API, duplicado y repetición
  rechazados, clasificación, panel de administración (y 401 sin token o con clave errónea), y una partida
  multijugador con dos navegadores (Playwright). Los datos de estas pruebas se borraron después.
- **No verificado**: el jurado con la API real de Claude, porque no hay clave en el entorno de pruebas ni en Netlify.
  Para medirlo: `npm run bench:judge -- --yes` con `ANTHROPIC_API_KEY` en tu `.env`.

## Créditos y referencias

Todo el arte (personajes, escenas, emblemas) es SVG original dibujado en código; el sonido se sintetiza en el navegador.
Las referencias al cine y los videojuegos (habitación 237, A113, teléfonos que suenan, alfombras de hotel…) son guiños
en forma de detalles y preguntas, sin reproducir fotogramas, carteles, logotipos ni recursos protegidos.
