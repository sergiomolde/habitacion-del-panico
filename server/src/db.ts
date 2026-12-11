import fs from 'node:fs';
import { PACKS, SEED_QUESTIONS } from './data/questions.js';
import { config } from './config.js';
import { migrate, schemaStatus } from './migrations.js';

// ─────────────────────────────────────────────────────────────
// Acceso a datos (PostgreSQL).
//  · Producción: Supabase mediante DATABASE_URL (pooler en modo transacción).
//  · Desarrollo y tests: PGlite (Postgres real compilado a WASM), sin instalar nada.
// Las consultas usan «?» como marcador y se traducen a $1, $2… automáticamente.
// El esquema se gestiona con migraciones versionadas (src/migrations.ts).
// ─────────────────────────────────────────────────────────────

export type Row = Record<string, unknown>;

interface Driver {
  query(text: string, params: unknown[]): Promise<{ rows: Row[]; affected: number }>;
  exec(text: string): Promise<void>;
  tx<T>(fn: (d: Driver) => Promise<T>): Promise<T>;
}

/** Convierte los «?» (fuera de literales) en $1, $2… */
export function toPg(sql: string): string {
  let out = '';
  let n = 0;
  let quoted = false;
  for (const ch of sql) {
    if (ch === "'") quoted = !quoted;
    out += ch === '?' && !quoted ? `$${++n}` : ch;
  }
  return out;
}

type Queryish = { query: (text: string, params?: unknown[]) => Promise<{ rows: unknown[]; rowCount: number | null }> };

async function pgDriver(url: string): Promise<Driver> {
  const pg = (await import('pg')).default;
  // BIGINT/NUMERIC como number (los valores del juego caben de sobra).
  pg.types.setTypeParser(20, (v: string) => Number(v));
  pg.types.setTypeParser(1700, (v: string) => Number(v));
  const pool = new pg.Pool({
    connectionString: url,
    max: 3,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 8_000,
    ssl: /sslmode=disable|localhost|127\.0\.0\.1/.test(url) ? undefined : { rejectUnauthorized: false },
  });
  pool.on('error', (e: Error) => console.error('pg pool', e.message));
  const wrap = (c: Queryish): Driver => ({
    async query(text, params) {
      const r = await c.query(toPg(text), params);
      return { rows: r.rows as Row[], affected: r.rowCount ?? 0 };
    },
    async exec(text) {
      await c.query(text);
    },
    tx: () => Promise.reject(new Error('transacción anidada')),
  });
  return {
    ...wrap(pool as unknown as Queryish),
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const r = await fn(wrap(client as unknown as Queryish));
        await client.query('COMMIT');
        return r;
      } catch (e) {
        await client.query('ROLLBACK').catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    },
  };
}

async function pgliteDriver(where: string): Promise<Driver> {
  // Import dinámico con nombre variable: el empaquetador de las funciones no lo incluye.
  const mod = '@electric-sql/pglite';
  const { PGlite } = (await import(mod)) as typeof import('@electric-sql/pglite');
  if (where !== 'memory') fs.mkdirSync(where, { recursive: true });
  const db = new PGlite(where === 'memory' ? undefined : where, {
    parsers: { 20: (v: string) => Number(v), 1700: (v: string) => Number(v) },
  });
  type Q = { query: typeof db.query; exec: typeof db.exec };
  const wrap = (c: Q): Driver => ({
    async query(text, params) {
      const r = await c.query(toPg(text), params);
      return { rows: r.rows as Row[], affected: r.affectedRows ?? 0 };
    },
    async exec(text) {
      await c.exec(text);
    },
    tx: () => Promise.reject(new Error('transacción anidada')),
  });
  const d: Driver = { ...wrap(db), tx: (fn) => db.transaction((t) => fn(wrap(t as unknown as Q))) };
  // Local y tests: la base es nuestra, así que se migra al arrancar.
  await migrate(d);
  await db.exec('SET search_path TO hdp');
  return d;
}

/**
 * Producción: el rol del servidor no tiene permisos de DDL (a propósito). Solo se comprueba
 * que alguien ha aplicado las migraciones (`npm run db:migrate`) y se avisa si no.
 */
async function checkSchema(d: Driver) {
  const st = await schemaStatus(d);
  if (st.pending.length) {
    console.error(
      `⚠ Esquema desactualizado: la base está en la migración ${st.current} y este código necesita la ${st.expected} ` +
        `(pendientes: ${st.pending.join(', ')}). Aplica las migraciones con «npm run db:migrate».`,
    );
  }
  if (st.modified.length) console.error(`⚠ Migraciones aplicadas que no coinciden con los ficheros: ${st.modified.join(', ')}`);
}

let driverP: Promise<Driver> | null = null;
function driver(): Promise<Driver> {
  driverP ??= (async () => {
    const d = config.databaseUrl ? await pgDriver(config.databaseUrl) : await pgliteDriver(config.pglitePath);
    if (config.databaseUrl) await checkSchema(d);
    await seed(d);
    return d;
  })().catch((e) => {
    driverP = null;
    throw e;
  });
  return driverP;
}

/** Interfaz de consultas: la misma dentro y fuera de una transacción. */
export class Db {
  constructor(private get: () => Promise<Driver>) {}
  async all<T = Row>(sql: string, ...params: unknown[]): Promise<T[]> {
    return (await (await this.get()).query(sql, params)).rows as T[];
  }
  async one<T = Row>(sql: string, ...params: unknown[]): Promise<T | undefined> {
    return (await this.all<T>(sql, ...params))[0];
  }
  /** Ejecuta y devuelve el número de filas afectadas. */
  async run(sql: string, ...params: unknown[]): Promise<number> {
    return (await (await this.get()).query(sql, params)).affected;
  }
  async exec(sql: string): Promise<void> {
    await (await this.get()).exec(sql);
  }
  /** Transacción: usa SOLO el `t` recibido dentro de `fn` (con PGlite, otra consulta esperaría al cerrojo). */
  async tx<T>(fn: (t: Db) => Promise<T>): Promise<T> {
    return (await this.get()).tx((d) => fn(new Db(async () => d)));
  }
}

export const db = new Db(driver);
export const dbReady = () => driver().then(() => undefined);
export const reseed = async () => seed(await driver());

// ── Semilla inicial (idempotente, segura con varias instancias a la vez) ──
async function seed(d: Driver) {
  const q = async (sql: string, params: unknown[] = []) => (await d.query(sql, params)).rows;
  const now = Date.now();
  const packs = ((await q('SELECT COUNT(*) AS n FROM packs'))[0] as { n: number }).n;
  if (packs === 0) {
    const params: unknown[] = [];
    const values = PACKS.map((p, i) => {
      params.push(p.id, p.name, p.description, p.icon, i);
      return '(?, ?, ?, ?, ?)';
    });
    await q(`INSERT INTO packs (id, name, description, icon, sort) VALUES ${values.join(', ')} ON CONFLICT (id) DO NOTHING`, params);
  }
  // Siempre: así las preguntas nuevas de la semilla llegan a bases ya creadas (las existentes no se tocan).
  {
    const params: unknown[] = [];
    const values = SEED_QUESTIONS.map((s) => {
      params.push(s.id, s.text, s.type, s.pack, s.difficulty, s.notes ?? '', JSON.stringify(s.obvious ?? []), JSON.stringify(s.accepted ?? []), now, now);
      return '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';
    });
    await q(
      `INSERT INTO questions (id, text, type, pack, difficulty, notes, obvious, accepted, created_at, updated_at)
       VALUES ${values.join(', ')} ON CONFLICT (id) DO NOTHING`,
      params,
    );
  }
}

// ── Métricas ─────────────────────────────────────────────────
export async function bump(day: string, key: string, by = 1, t: Db = db) {
  await t.run(
    'INSERT INTO metrics (day, key, value) VALUES (?, ?, ?) ON CONFLICT (day, key) DO UPDATE SET value = metrics.value + excluded.value',
    day,
    key,
    by,
  );
}
