import express, { type NextFunction, type Request, type Response } from 'express';
import { config } from './config.js';
import { api } from './routes/api.js';
import { admin } from './routes/admin.js';
import { multi } from './multiplayer.js';
import { rateLimit } from './security.js';

/** Aplicación Express compartida por el servidor local (index.ts) y la función de Netlify. */
export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: '32kb' }));

  const router = express.Router();
  router.use(rateLimit('global', 240, 120));
  router.use('/admin', admin);
  router.use('/multi', multi);
  router.use('/', api);
  router.use((_req, res) => {
    res.status(404).json({ error: 'No existe' });
  });
  // Errores no controlados (p. ej. base de datos caída): nunca se filtran detalles internos.
  router.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    if (!res.headersSent) res.status(500).json({ error: 'Algo se ha movido en la oscuridad. Inténtalo de nuevo.' });
  });

  app.use('/api', router);
  // Netlify invoca la función con su ruta interna cuando no hay reescritura.
  app.use('/.netlify/functions/api', router);
  return app;
}
