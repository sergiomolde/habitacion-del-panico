// Limpieza diaria: caché de evaluaciones caducada, registros antiguos, límites y salas abandonadas.
import { purgeEvaluationCache } from '../../server/src/judge/index.js';

export default async () => {
  const n = await purgeEvaluationCache();
  return new Response(`purgadas ${n}`);
};

export const config = { schedule: '@daily' };
