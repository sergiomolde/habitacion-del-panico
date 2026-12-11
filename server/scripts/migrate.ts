/**
 * Aplica (o consulta) las migraciones del esquema en una base PostgreSQL.
 *
 *   npm run db:migrate            aplica las pendientes
 *   npm run db:migrate -- --status   solo muestra el estado
 *
 * Necesita MIGRATION_DATABASE_URL: una conexión con permisos de propietario sobre el esquema
 * «hdp» (en Supabase, la cadena de conexión directa o del pooler en modo sesión con el usuario
 * «postgres»). NO es la DATABASE_URL del servidor: ese rol no tiene permisos de DDL a propósito.
 */
import pg from 'pg';
import { loadMigrations, migrate, schemaStatus, type MigrationConn } from '../src/migrations.js';

const url = process.env.MIGRATION_DATABASE_URL;
const statusOnly = process.argv.includes('--status');

if (!url) {
  console.error('Falta MIGRATION_DATABASE_URL (conexión de propietario; no uses la DATABASE_URL del servidor).');
  process.exit(1);
}

const client = new pg.Client({
  connectionString: url,
  ssl: /sslmode=disable|localhost|127\.0\.0\.1/.test(url) ? undefined : { rejectUnauthorized: false },
  connectionTimeoutMillis: 10_000,
});

const conn: MigrationConn = {
  query: async (text, params) => ({ rows: (await client.query(text, params)).rows }),
  exec: async (text) => {
    await client.query(text);
  },
  async tx(fn) {
    await client.query('BEGIN');
    try {
      const r = await fn(conn);
      await client.query('COMMIT');
      return r;
    } catch (e) {
      await client.query('ROLLBACK').catch(() => {});
      throw e;
    }
  },
};

try {
  await client.connect();
  const migrations = loadMigrations();
  const before = await schemaStatus(conn, migrations);
  console.log(`Esquema en la migración ${before.current} · el código espera la ${before.expected}`);
  if (before.modified.length) {
    console.error(`✗ Migraciones aplicadas que ya no coinciden con su fichero: ${before.modified.join(', ')}`);
    process.exitCode = 1;
  } else if (statusOnly) {
    console.log(before.pending.length ? `Pendientes: ${before.pending.join(', ')}` : 'Al día.');
  } else if (!before.pending.length) {
    console.log('Nada que aplicar.');
  } else {
    const r = await migrate(conn, { migrations, log: (s) => console.log(s) });
    console.log(`Aplicadas ${r.applied.length} migraciones. Esquema en la ${r.current}.`);
  }
} catch (e) {
  console.error('✗', (e as Error).message);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
