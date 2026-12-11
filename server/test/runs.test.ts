import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { db } from '../src/db.js';
import { reportTimeout, runSummary, serveNext, startRun, submitAnswer } from '../src/game/runs.js';
import { issuePlayerToken, verifyPlayerToken } from '../src/security.js';

async function newPlayer() {
  const id = randomUUID();
  await db.run('INSERT INTO players (id, name, character, created_at, last_seen) VALUES (?, ?, ?, ?, ?)', id, 'Test', 'sergio', Date.now(), Date.now());
  return id;
}

describe('identidad anónima firmada', () => {
  it('acepta el token emitido y rechaza uno manipulado', () => {
    const t = issuePlayerToken('abc');
    expect(verifyPlayerToken(t)).toBe('abc');
    expect(verifyPlayerToken(t.replace(/^abc/, 'xyz'))).toBeNull();
    expect(verifyPlayerToken('abc.deadbeef')).toBeNull();
  });
});

describe('partidas con autoridad del servidor', () => {
  it('juega una diaria completa; la puntuación la calcula el servidor', async () => {
    const p = await newPlayer();
    const run = await startRun(p, 'daily', 'sergio', {});
    let total = 0;
    for (let i = 0; i < 7; i++) {
      const q = await serveNext(run.runId, p);
      expect(q.index).toBe(i);
      const r = await submitAnswer(run.runId, p, i, 'Dentro de una tostadora encantada');
      total += r.verdict.points;
      expect(r.score).toBe(total);
      expect(r.finished).toBe(i === 6);
    }
    const s = await runSummary(run.runId, p);
    expect(s.score).toBe(total);
    expect(s.answers).toHaveLength(7);
  });

  it('impide repetir la diaria del mismo día', async () => {
    const p = await newPlayer();
    const run = await startRun(p, 'daily', 'sergio', {});
    await db.run('UPDATE runs SET finished = 1 WHERE id = ?', run.runId);
    await expect(startRun(p, 'daily', 'sergio', {})).rejects.toThrow(/Ya has jugado/);
  });

  it('la diaria de una versión no bloquea la de otra, y el pack fija su versión', async () => {
    const p = await newPlayer();
    const run = await startRun(p, 'daily', 'sergio', { edition: 'terror' });
    await db.run('UPDATE runs SET finished = 1 WHERE id = ?', run.runId);
    const other = await startRun(p, 'daily', 'sergio', { edition: 'clasica' });
    expect(other.edition).toBe('clasica');
    expect(other.runId).not.toBe(run.runId);
    const pack = await startRun(p, 'pack', 'sergio', { packId: 'db-pixar', edition: 'terror' });
    expect(pack.edition).toBe('dibujos');
  });

  it('recargar no reinicia el reloj: devuelve el mismo plazo', async () => {
    const p = await newPlayer();
    const run = await startRun(p, 'endless', 'nybu', {});
    const a = await serveNext(run.runId, p);
    const b = await serveNext(run.runId, p);
    expect(b.index).toBe(a.index);
    expect(b.deadline).toBe(a.deadline);
  });

  it('rechaza envíos duplicados y respuestas a preguntas no activas', async () => {
    const p = await newPlayer();
    const run = await startRun(p, 'endless', 'eric', {});
    await serveNext(run.runId, p);
    await expect(submitAnswer(run.runId, p, 3, 'hola')).rejects.toThrow(/no está activa/);
    const [r1, r2] = await Promise.allSettled([
      submitAnswer(run.runId, p, 0, 'Un sacacorchos'),
      submitAnswer(run.runId, p, 0, 'Un sacacorchos'),
    ]);
    expect([r1.status, r2.status].sort()).toEqual(['fulfilled', 'rejected']);
  });

  it('no acepta un «tiempo agotado» adelantado por el cliente', async () => {
    const p = await newPlayer();
    const run = await startRun(p, 'endless', 'roberto', {});
    await serveNext(run.runId, p);
    await expect(reportTimeout(run.runId, p, 0)).rejects.toThrow(/Todavía queda tiempo/);
  });

  it('una respuesta fuera de plazo cuenta como tiempo agotado y quita vida', async () => {
    const p = await newPlayer();
    const run = await startRun(p, 'endless', 'natalia', {});
    await serveNext(run.runId, p);
    await db.run('UPDATE runs SET deadline = ? WHERE id = ?', Date.now() - 10_000, run.runId);
    const r = await submitAnswer(run.runId, p, 0, 'Respuesta tardía brillante');
    expect(r.verdict.timedOut).toBe(true);
    expect(r.verdict.points).toBe(0);
    expect(r.lives).toBe(2);
  });

  it('otra persona no puede leer ni jugar tu partida', async () => {
    const p = await newPlayer();
    const intruder = await newPlayer();
    const run = await startRun(p, 'endless', 'sergio', {});
    await expect(serveNext(run.runId, intruder)).rejects.toThrow();
  });

  it('los vetados no cuentan en el puesto ni en el total de la diaria', async () => {
    const date = '2000-01-01'; // fecha propia: no la comparte ninguna otra prueba
    const honest = await newPlayer();
    const cheater = await newPlayer();
    await db.run('UPDATE players SET banned = 1 WHERE id = ?', cheater);
    const ids: Record<string, string> = {};
    for (const [p, score] of [[honest, 100], [cheater, 700]] as const) {
      ids[p] = randomUUID();
      await db.run(
        `INSERT INTO runs (id, player_id, mode, date, character, question_ids, score, finished, ranked, created_at, finished_at)
         VALUES (?, ?, 'daily', ?, 'sergio', '[]', ?, 1, 1, ?, ?)`,
        ids[p], p, date, score, Date.now(), Date.now(),
      );
    }
    const s = await runSummary(ids[honest]!, honest);
    expect(s.position).toBe(1);
    expect(s.totalPlayers).toBe(1);
  });
});

