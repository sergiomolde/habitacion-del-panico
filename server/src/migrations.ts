import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { SERVER_ROOT } from './config.js';

// ─────────────────────────────────────────────────────────────
// Migraciones versionadas del esquema.
//  · Ficheros sql/migrations/NNNN_nombre.sql, en orden, cada uno en su transacción.
//  · Se registran en hdp.schema_migrations con su suma SHA-256: editar una migración
//    ya aplicada es un error (se crea una nueva en su lugar).
//  · Local y tests (PGlite): se aplican al arrancar.
//  · Producción: el servidor usa un rol SIN permisos de DDL y solo comprueba que el esquema
//    está al día; se aplican con `npm run db:migrate` y una conexión de propietario.
// ─────────────────────────────────────────────────────────────

/** Última migración que necesita este código. Un test comprueba que coincide con los ficheros. */
export const LATEST_MIGRATION = 3;

export interface Migration {
  version: number;
  name: string;
  file: string;
  sql: string;
  checksum: string;
}

export interface MigrationConn {
  query(text: string, params?: unknown[]): Promise<{ rows: Array<Record<string, unknown>> }>;
  exec(text: string): Promise<void>;
  tx<T>(fn: (c: MigrationConn) => Promise<T>): Promise<T>;
}

export const MIGRATIONS_DIR = path.join(SERVER_ROOT, 'sql', 'migrations');

const sha256 = (s: string) => crypto.createHash('sha256').update(s.replace(/\r\n/g, '\n')).digest('hex');

export function loadMigrations(dir = MIGRATIONS_DIR): Migration[] {
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  const out = files.map((file) => {
    const m = /^(\d{4})_([a-z0-9_]+)\.sql$/.exec(file);
    if (!m) throw new Error(`Nombre de migración no válido: ${file} (formato NNNN_nombre.sql)`);
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    return { version: Number(m[1]), name: m[2]!, file, sql, checksum: sha256(sql) };
  });
  out.forEach((m, i) => {
    if (m.version !== i + 1) throw new Error(`Migraciones no consecutivas: se esperaba ${String(i + 1).padStart(4, '0')} y hay ${m.file}`);
  });
  return out;
}

const TABLE = `CREATE SCHEMA IF NOT EXISTS hdp;
CREATE TABLE IF NOT EXISTS hdp.schema_migrations (
  version INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  checksum TEXT NOT NULL,
  applied_at BIGINT NOT NULL
);`;

export interface MigrationReport {
  applied: Migration[];
  current: number;
}

/** Aplica las migraciones pendientes. Requiere permisos de propietario sobre el esquema «hdp». */
export async function migrate(conn: MigrationConn, opts: { log?: (s: string) => void; migrations?: Migration[] } = {}): Promise<MigrationReport> {
  const log = opts.log ?? (() => {});
  const all = opts.migrations ?? loadMigrations();
  await conn.exec(TABLE);
  const applied: Migration[] = [];
  for (const m of all) {
    const done = await conn.tx(async (t) => {
      // Un solo migrador a la vez (dos despliegues simultáneos, varias instancias…).
      await t.query('SELECT pg_advisory_xact_lock(727274)');
      const row = (await t.query('SELECT checksum FROM hdp.schema_migrations WHERE version = $1', [m.version])).rows[0];
      if (row) {
        if (row.checksum !== m.checksum) {
          throw new Error(
            `La migración ${m.file} ya se aplicó y su contenido ha cambiado. No edites migraciones aplicadas: crea una nueva.`,
          );
        }
        return false;
      }
      await t.exec('SET LOCAL search_path TO hdp');
      await t.exec(m.sql);
      await t.query('INSERT INTO hdp.schema_migrations (version, name, checksum, applied_at) VALUES ($1, $2, $3, $4)', [
        m.version,
        m.name,
        m.checksum,
        Date.now(),
      ]);
      return true;
    });
    if (done) {
      applied.push(m);
      log(`  ✓ ${m.file}`);
    }
  }
  return { applied, current: all.length ? all[all.length - 1]!.version : 0 };
}

export interface SchemaStatus {
  current: number;
  expected: number;
  pending: number[];
  modified: number[];
}

/** Estado del esquema (solo lectura): lo usa el servidor en producción al arrancar. */
export async function schemaStatus(conn: Pick<MigrationConn, 'query'>, migrations?: Migration[]): Promise<SchemaStatus> {
  let rows: Array<Record<string, unknown>> = [];
  try {
    rows = (await conn.query('SELECT version, checksum FROM hdp.schema_migrations ORDER BY version')).rows;
  } catch {
    rows = [];
  }
  const have = new Map(rows.map((r) => [Number(r.version), String(r.checksum)]));
  const current = rows.length ? Math.max(...have.keys()) : 0;
  const files = migrations ?? safeLoad();
  const expected = files ? Math.max(LATEST_MIGRATION, ...files.map((m) => m.version)) : LATEST_MIGRATION;
  const pending: number[] = [];
  for (let v = 1; v <= expected; v++) if (!have.has(v)) pending.push(v);
  const modified = (files ?? []).filter((m) => have.has(m.version) && have.get(m.version) !== m.checksum).map((m) => m.version);
  return { current, expected, pending, modified };
}

/** En la función de Netlify los .sql pueden no estar empaquetados: entonces basta con LATEST_MIGRATION. */
function safeLoad(): Migration[] | null {
  try {
    return loadMigrations();
  } catch {
    return null;
  }
}
