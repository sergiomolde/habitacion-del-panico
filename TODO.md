# TODO · HABITACIÓN DEL PÁNICO

Ideas y pendientes para próximas versiones. Ordenadas por prioridad dentro de cada bloque.
Marca con `[x]` lo que se vaya completando.

## 🔴 Pendiente inmediato

- [ ] Añadir crédito a la cuenta de Anthropic de la clave de Netlify (hoy todas las llamadas fallan con
      «credit balance is too low» y evalúa el juez local).
- [ ] Repetir la prueba en producción con la IA activa: comprobar `source: "ia"` y la latencia real frente al
      límite de 7 s (`JUDGE_TIMEOUT_MS`).
- [ ] Ejecutar `npm run bench:judge -- --yes` y elegir modelo/esfuerzo con datos reales de coste, latencia y
      consistencia; documentar los resultados en el README.
- [ ] Cambiar la contraseña de administración generada (`ADMIN_PASSWORD` en Netlify).
- [ ] Subir el código a un repositorio Git y conectar Netlify para desplegar en cada push.

## 🛡️ Integridad y anti-trampas

- [ ] Cuentas opcionales (enlace mágico por email o OAuth) para impedir repetir la diaria creando identidades nuevas.
- [ ] Verificación anti-bots ligera al registrar identidades (p. ej. Turnstile) si aparecen abusos.
- [ ] Detección de respuestas automatizadas: tiempos de respuesta anómalos, patrones repetidos entre identidades
      de la misma IP.
- [ ] Panel de administración: vista de jugadores sospechosos y acciones en lote (vetar, invalidar partidas).
- [ ] Recalcular la clasificación del día al corregir manualmente una evaluación (hoy solo afecta a las nuevas).
- [ ] Autenticación de dos factores o lista de IP permitidas para el panel de administración.

## 🤖 Jurado IA

- [ ] Juez local más estricto con la relevancia en preguntas creativas (hoy acepta respuestas fuera de tema si no
      hay IA).
- [ ] Reevaluar con la IA, en segundo plano, las respuestas que juzgó el juez local cuando la IA no estaba disponible.
- [ ] Usar la API de lotes (Message Batches) para reevaluaciones masivas a mitad de precio.
- [ ] Revisión semanal automática de las evaluaciones marcadas («raras», inválidas, «habitante»).
- [ ] Alertas al administrador cuando se acerque el tope diario de llamadas o suba la tasa de errores.
- [ ] Métricas de coste por día y por modelo en una gráfica del panel.

## 🎮 Juego

- [ ] Modo «Contrarreloj»: 15 s por pregunta y multiplicador de puntos.
- [ ] Desafíos semanales temáticos (Halloween, Navidad sangrienta, viernes 13).
- [ ] Más packs de preguntas y editor de packs de la comunidad con moderación.
- [ ] Logros nuevos y secretos adicionales en la habitación.
- [ ] Historial de partidas en el perfil con las mejores respuestas de siempre.
- [ ] Compartir una respuesta concreta como tarjeta de imagen.
- [ ] Clasificación semanal y mensual además de la diaria.

## 🎭 Personalización

- [x] Crear un apartado de aspectos para personajes donde se pueda personalizar a cada uno con aspectos
      relacionados suyos (incluyendo su aspecto principal) → pantalla «Camerino» (`#/skins`).
- [x] Aspectos para ROBERTO: Gamer, Futbolista terrorífico
- [x] Aspectos para NATALIA: Disfraz de gato raza Nebelung, Vigilante de seguridad terrorífico
- [x] Aspectos para SERGIO: Disfraz de perro raza podenco cruzado con chihuahua, Gnomo terrorífico
- [x] Aspectos para NYBU: Disfraz de Gryffindor, Mimo terrorífico
- [x] Aspectos para ERIC: Disfraz perro raza Cocker spaniel negro, Banano terrorífico
- [ ] Desbloquear aspectos con logros o rangos (hoy todos están disponibles desde el principio).
- [x] Mostrar el aspecto en la tarjeta para compartir (nombre y color del aspecto en la tarjeta).

## 👥 Multijugador

- [ ] Salas públicas con emparejamiento rápido.
- [ ] Modo espectador (ver una sala sin jugar).
- [ ] Votación del público: los jugadores votan la mejor respuesta de cada ronda y suma puntos extra.
- [ ] Ajustes de sala: número de preguntas, segundos por pregunta, pack.
- [ ] Reducir invocaciones: sondeo adaptativo (más lento en el vestíbulo, pausa con la pestaña oculta) o pasar a
      Server-Sent Events / WebSocket si se cambia de plan de alojamiento.
- [ ] Chat de reacciones rápidas (emojis predefinidos, sin texto libre).

## 🌐 Plataforma y accesibilidad

- [ ] PWA instalable con recordatorio diario opcional (notificaciones push).
- [ ] Traducción al inglés (interfaz y preguntas) con jurado multilingüe.
- [x] Revisión de accesibilidad completa: lectores de pantalla, contraste y navegación por teclado.
- [x] Modo de alto contraste y tamaño de texto ajustable.
- [x] Sonido: más ambientes por fase y control de volumen independiente para música y efectos.

## 🔧 Técnico

- [x] Integración continua (GitHub Actions): typecheck, tests en Node 20 y 22 y en Windows.
- [x] Tests de extremo a extremo con Playwright en CI contra un despliegue de vista previa.
- [x] Migraciones versionadas del esquema (`server/sql/migrations` + `npm run db:migrate`).
- [ ] Copias de seguridad programadas de la base de datos de Supabase y procedimiento de restauración probado.
- [ ] Monitorización de errores de las funciones (logs estructurados y alertas).
- [ ] Desactivar el script de Netlify que bloquea la CSP (aviso inofensivo en consola) o ajustar la política.
- [ ] Índices adicionales si crecen los datos (consultas del archivo y del panel).
