import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { config } from './config.js';
import { dbReady } from './db.js';
import { createApp } from './app.js';
import { aiEnabled, purgeEvaluationCache } from './judge/index.js';

// Servidor local (desarrollo o despliegue propio). En Netlify se usa netlify/functions/api.ts.
const app = createApp();

app.use((_req, res, next) => {
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self'; media-src 'self' blob: data:",
  );
  next();
});
if (fs.existsSync(config.clientDist)) {
  app.use(express.static(config.clientDist, { maxAge: '1h', index: false }));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(config.clientDist, 'index.html')));
}

await dbReady();
app.listen(config.port, () => {
  console.log(`🩸 HABITACIÓN DEL PÁNICO escuchando en http://localhost:${config.port}`);
  console.log(config.databaseUrl ? '   Base de datos: PostgreSQL (DATABASE_URL)' : `   Base de datos: PGlite local en ${config.pglitePath}`);
  console.log(
    aiEnabled()
      ? `   Juez: IA (${config.judgeModel}, esfuerzo ${config.judgeEffort}) + caché + juez local de respaldo`
      : '   Juez: LOCAL (sin credenciales de la API de Claude). Define ANTHROPIC_API_KEY para activar la IA.',
  );
  console.log(config.adminPassword ? '   Panel de administración: activo (/admin)' : '   Panel de administración: desactivado (define ADMIN_PASSWORD)');
});

const purge = async () => {
  const n = await purgeEvaluationCache().catch(() => 0);
  if (n) console.log(`Caché de evaluaciones: ${n} entradas caducadas eliminadas`);
};
void purge();
setInterval(() => void purge(), 6 * 3600_000).unref();
