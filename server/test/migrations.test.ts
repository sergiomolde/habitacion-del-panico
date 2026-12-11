import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { LATEST_MIGRATION, loadMigrations, migrate, schemaStatus, type MigrationConn } from '../src/migrations.js';

/** Base PGlite nueva y vacía, con la misma interfaz que el driver real. */
function freshDb(): MigrationConn {
  const db = new PGlite();
  type Q = { query: typeof db.query; exec: typeof db.exec };
  const wrap = (c: Q): MigrationConn => ({
    query: async (text, params) => ({ rows: (await c.query(text, params)).rows as Array<Record<string, unknown>> }),
    exec: async (text) => {
      await c.exec(text);
    },
    tx: () => Promise.reject(new Error('anidada')),
  });
  return { ...wrap(db), tx: (fn) => db.transaction((t) => fn(wrap(t as unknown as Q))) };
}

describe('migraciones del esquema', () => {
  it('los ficheros son consecutivos y LATEST_MIGRATION apunta al último', () => {
    const ms = loadMigrations();
    expect(ms.map((m) => m.version)).toEqual(ms.map((_, i) => i + 1));
    expect(LATEST_MIGRATION).toBe(ms[ms.length - 1]!.version);
  });

  it('una base vacía queda al día y repetir no hace nada', async () => {
    const db = freshDb();
    const first = await migrate(db);
    expect(first.applied.map((m) => m.version)).toEqual(loadMigrations().map((m) => m.version));
    const again = await migrate(db);
    expect(again.applied).toHaveLength(0);
    expect(await schemaStatus(db)).toMatchObject({ current: LATEST_MIGRATION, pending: [], modified: [] });
    // La 0002 añadió la columna del aspecto
    const cols = (await db.query("SELECT column_name FROM information_schema.columns WHERE table_schema = 'hdp' AND table_name = 'mp_players'")).rows.map((r) => r.column_name);
    expect(cols).toContain('skin');
    // RLS activado en todas las tablas del juego (0003)
    const noRls = (await db.query("SELECT relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'hdp' AND c.relkind = 'r' AND NOT c.relrowsecurity")).rows;
    expect(noRls).toEqual([]);
  });

  it('una base a medias aplica solo lo pendiente', async () => {
    const db = freshDb();
    const all = loadMigrations();
    await migrate(db, { migrations: all.slice(0, 1) });
    expect((await schemaStatus(db, all)).pending).toEqual(all.slice(1).map((m) => m.version));
    const r = await migrate(db, { migrations: all });
    expect(r.applied.map((m) => m.version)).toEqual(all.slice(1).map((m) => m.version));
  });

  it('editar una migración ya aplicada es un error (y no se aplica nada más)', async () => {
    const db = freshDb();
    const all = loadMigrations();
    await migrate(db, { migrations: all });
    const tampered = all.map((m) => (m.version === 2 ? { ...m, sql: m.sql + '\n-- cambio', checksum: 'otro' } : m));
    await expect(migrate(db, { migrations: tampered })).rejects.toThrow(/ya se aplicó y su contenido ha cambiado/);
    expect((await schemaStatus(db, tampered)).modified).toEqual([2]);
  });

  it('una migración que falla no deja nada a medias', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hdp-mig-'));
    for (const m of loadMigrations()) fs.writeFileSync(path.join(dir, m.file), m.sql);
    const next = String(LATEST_MIGRATION + 1).padStart(4, '0');
    fs.writeFileSync(path.join(dir, `${next}_rota.sql`), 'CREATE TABLE a_medias (id INT);\nSELECT * FROM tabla_que_no_existe;');
    const db = freshDb();
    await expect(migrate(db, { migrations: loadMigrations(dir) })).rejects.toThrow();
    const st = await schemaStatus(db, loadMigrations(dir));
    expect(st.current).toBe(LATEST_MIGRATION);
    expect((await db.query("SELECT to_regclass('hdp.a_medias') AS t")).rows[0]!.t).toBeNull();
  });

  it('rechaza nombres mal formados o huecos en la numeración', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hdp-mig-'));
    fs.writeFileSync(path.join(dir, '0001_a.sql'), 'SELECT 1;');
    fs.writeFileSync(path.join(dir, '0003_c.sql'), 'SELECT 1;');
    expect(() => loadMigrations(dir)).toThrow(/no consecutivas/);
    fs.writeFileSync(path.join(dir, '2-mal.sql'), 'SELECT 1;');
    expect(() => loadMigrations(dir)).toThrow(/no válido/);
  });
});
