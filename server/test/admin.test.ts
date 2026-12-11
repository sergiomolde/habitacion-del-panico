import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { config } from '../src/config.js';
import { db } from '../src/db.js';
import { issueAdminToken } from '../src/security.js';

let server: Server;
let base = '';

beforeAll(async () => {
  config.adminPassword = 'test-admin';
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/admin`;
});
afterAll(() => server.close());

describe('recursos', () => {
  it('aceptar con categoría corrige el veredicto, paga la diferencia y deja la corrección en evaluaciones', async () => {
    const player = randomUUID();
    const run = randomUUID();
    const now = Date.now();
    await db.run('INSERT INTO players (id, name, character, created_at, last_seen) VALUES (?, ?, ?, ?, ?)', player, 'Test', 'sergio', now, now);
    await db.run(
      `INSERT INTO runs (id, player_id, mode, date, character, question_ids, score, finished, ranked, created_at, finished_at)
       VALUES (?, ?, 'daily', '2000-01-02', 'sergio', '["q001"]', 50, 1, 1, ?, ?)`,
      run, player, now, now,
    );
    await db.run(
      `INSERT INTO run_answers (run_id, idx, question_id, answer, verdict, points, elapsed_ms, created_at)
       VALUES (?, 0, 'q001', 'Torrente', ?, 0, 1000, ?)`,
      run, JSON.stringify({ isValid: false, rarity: 'victima', points: 0, flags: ['no_verificada'] }), now,
    );
    const appeal = (await db.one<{ id: number }>(
      `INSERT INTO appeals (evaluation_id, player_id, run_id, idx, question_id, answer, comment, created_at)
       VALUES (NULL, ?, ?, 0, 'q001', 'Torrente', '', ?) RETURNING id`,
      player, run, now,
    ))!.id;

    const res = await fetch(`${base}/appeals/${appeal}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'x-admin-token': issueAdminToken() },
      body: JSON.stringify({ status: 'aceptado', rarity: 'expediente' }),
    });
    expect(await res.json()).toEqual({ ok: true, delta: 60 });

    expect((await db.one<{ score: number }>('SELECT score FROM runs WHERE id = ?', run))!.score).toBe(110);
    const a = (await db.one<{ status: string; evaluation_id: number }>('SELECT status, evaluation_id FROM appeals WHERE id = ?', appeal))!;
    expect(a.status).toBe('aceptado');
    const ev = (await db.one<{ result: string; override: number }>('SELECT result, override FROM evaluations WHERE id = ?', a.evaluation_id))!;
    expect(ev.override).toBe(1);
    expect(JSON.parse(ev.result)).toMatchObject({ isValid: true, rarity: 'expediente' });
  });
});
