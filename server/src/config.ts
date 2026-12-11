import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

// Funciona como ESM (tsx, tests) y como CommonJS (función de Netlify empaquetada).
const here = typeof __dirname !== 'undefined' ? __dirname : path.dirname(fileURLToPath(import.meta.url));
export const SERVER_ROOT = path.resolve(here, '..');
export const PROJECT_ROOT = path.resolve(SERVER_ROOT, '..');

// Carga mínima de .env (sin dependencias). Las variables reales del entorno tienen prioridad.
for (const file of [path.join(PROJECT_ROOT, '.env'), path.join(SERVER_ROOT, '.env')]) {
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || m[1]!.startsWith('#')) continue;
    const key = m[1]!;
    const value = m[2]!.replace(/^["']|["']$/g, '');
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

const env = process.env;
/** En Netlify (o con DATABASE_URL) el sistema de ficheros no es persistente: todo va a Postgres. */
const serverless = !!(env.NETLIFY || env.AWS_LAMBDA_FUNCTION_NAME || env.DATABASE_URL);
const dataDir = path.resolve(PROJECT_ROOT, env.DATA_DIR ?? 'data');
if (!serverless) fs.mkdirSync(dataDir, { recursive: true });

function loadSecret(): string {
  if (env.SERVER_SECRET && env.SERVER_SECRET.length >= 32) return env.SERVER_SECRET;
  if (serverless) throw new Error('SERVER_SECRET (32+ caracteres) es obligatorio en producción');
  const file = path.join(dataDir, 'server-secret.key');
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8').trim();
  const s = crypto.randomBytes(48).toString('base64url');
  fs.writeFileSync(file, s, { mode: 0o600 });
  return s;
}

const int = (v: string | undefined, d: number) => (v && /^\d+$/.test(v) ? parseInt(v, 10) : d);

export const config = {
  port: int(env.PORT, 8787),
  production: env.NODE_ENV === 'production',
  /** Postgres (Supabase u otro). Sin ella, se usa PGlite (Postgres embebido) en DATA_DIR. */
  databaseUrl: env.DATABASE_URL ?? '',
  /** Directorio de PGlite; «memory» = base de datos en memoria (tests). */
  pglitePath: env.PGLITE_PATH ?? path.join(dataDir, 'pglite'),
  dataDir,
  secret: loadSecret(),
  /** Panel de administración desactivado si no se define. */
  adminPassword: env.ADMIN_PASSWORD ?? '',
  /** Altas de jugador por minuto e IP. Solo las E2E (todas desde 127.0.0.1) lo suben. */
  registerPerMinute: int(env.REGISTER_PER_MINUTE, 6),
  /** La IA se activa si el SDK encuentra credenciales (ANTHROPIC_API_KEY, etc.) y JUDGE_DISABLED != 1. */
  judgeDisabled: env.JUDGE_DISABLED === '1',
  judgeModel: env.JUDGE_MODEL ?? 'claude-opus-5-5',
  judgeEffort: (env.JUDGE_EFFORT ?? 'low') as 'low' | 'medium' | 'high',
  judgeTimeoutMs: int(env.JUDGE_TIMEOUT_MS, 9000),
  judgeMaxConcurrent: int(env.JUDGE_MAX_CONCURRENT, 8),
  judgeMaxQueue: int(env.JUDGE_MAX_QUEUE, 200),
  judgeDailyCallLimit: int(env.JUDGE_DAILY_CALL_LIMIT, 5000),
  /** Tope global de llamadas a la IA por minuto (todas las instancias). */
  judgeMaxPerMinute: int(env.JUDGE_MAX_PER_MINUTE, 120),
  /** Mínimo de respuestas a una pregunta para que la rareza observada influya. */
  raritySampleMin: int(env.RARITY_SAMPLE_MIN, 20),
  /** Días que se conservan las evaluaciones en caché (las corregidas a mano no caducan). */
  cacheTtlDays: int(env.CACHE_TTL_DAYS, 45),
  trustProxy: env.TRUST_PROXY === '1' || serverless,
  serverless,
  clientDist: path.join(PROJECT_ROOT, 'client', 'dist'),
};
