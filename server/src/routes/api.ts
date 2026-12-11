import crypto from 'node:crypto';
import { Router, type Response } from 'express';
import {
  CHARACTER_IDS,
  asEdition,
  challengeNumberFor,
  todayKey,
  type CharacterId,
  type GameMode,
  type LeaderboardEntry,
} from '@hdp/shared';
import { db } from '../db.js';
import { aiEnabled } from '../judge/index.js';
import { archiveDates, dailyQuestionIds } from '../game/daily.js';
import { HttpError, dailyStatus, reportTimeout, runSummary, serveNext, startRun, submitAnswer } from '../game/runs.js';
import {
  clientIp,
  hashIp,
  issuePlayerToken,
  rateLimit,
  requirePlayer,
  sanitizeName,
  type AuthedRequest,
} from '../security.js';
import { config } from '../config.js';

export const api = Router();

function handle(res: Response, err: unknown) {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Algo se ha movido en la oscuridad. Inténtalo de nuevo.' });
}

const asCharacter = (c: unknown): CharacterId => (CHARACTER_IDS.includes(c as CharacterId) ? (c as CharacterId) : 'sergio');

api.get('/config', (_req, res) => {
  const today = todayKey();
  res.json({
    aiEnabled: aiEnabled(),
    judgeModel: aiEnabled() ? config.judgeModel : null,
    serverNow: Date.now(),
    today,
    challengeNumber: challengeNumberFor(today),
    adminEnabled: !!config.adminPassword,
  });
});

// ── Jugadores (sin registro: identidad anónima firmada) ──────
api.post('/players', rateLimit('register', config.registerPerMinute, config.registerPerMinute + 4), async (req, res) => {
  const id = crypto.randomUUID();
  const now = Date.now();
  await db.run(
    'INSERT INTO players (id, name, character, created_at, last_seen, ip_hash) VALUES (?, ?, ?, ?, ?, ?)',
    id,
    sanitizeName(req.body?.name),
    asCharacter(req.body?.character),
    now,
    now,
    hashIp(clientIp(req)),
  );
  res.json({ id, token: issuePlayerToken(id) });
});

api.patch('/players/me', requirePlayer, rateLimit('profile', 20), async (req: AuthedRequest, res) => {
  await db.run(
    'UPDATE players SET name = ?, character = ? WHERE id = ?',
    sanitizeName(req.body?.name),
    asCharacter(req.body?.character),
    req.playerId!,
  );
  res.json({ ok: true });
});

api.get('/players/me', requirePlayer, async (req: AuthedRequest, res) => {
  res.json(await db.one('SELECT id, name, character FROM players WHERE id = ?', req.playerId!));
});

// ── Packs ────────────────────────────────────────────────────
api.get('/packs', async (req, res) => {
  // Por versión; «global» (o sin versión) lista los de todas.
  const edition = req.query.edition ? asEdition(req.query.edition) : 'global';
  const packs = await db.all(
    `SELECT p.id, p.name, p.description, p.icon, p.edition, COUNT(q.id) AS questions
     FROM packs p LEFT JOIN questions q ON q.pack = p.id AND q.active = 1
     WHERE p.active = 1 AND (? = 'global' OR p.edition = ?) GROUP BY p.id ORDER BY p.sort, p.name`,
    edition,
    edition,
  );
  res.setHeader('Cache-Control', 'public, max-age=60');
  res.json(packs);
});

// ── Desafío diario ───────────────────────────────────────────
api.get('/daily/status', requirePlayer, async (req: AuthedRequest, res) => {
  const edition = asEdition(req.query.edition);
  await dailyQuestionIds(todayKey(), edition);
  res.json(await dailyStatus(req.playerId!, edition));
});

// ── Partidas ─────────────────────────────────────────────────
api.post('/runs', requirePlayer, rateLimit('runs', 20, 10), async (req: AuthedRequest, res) => {
  try {
    const mode = String(req.body?.mode) as GameMode;
    if (!['daily', 'endless', 'archive', 'pack'].includes(mode)) throw new HttpError(400, 'Modo no válido');
    res.json(
      await startRun(req.playerId!, mode, asCharacter(req.body?.character), {
        packId: req.body?.packId,
        date: req.body?.date,
        edition: asEdition(req.body?.edition),
      }),
    );
  } catch (e) {
    handle(res, e);
  }
});

api.post('/runs/:id/next', requirePlayer, rateLimit('next', 60, 20), async (req: AuthedRequest, res) => {
  try {
    res.json(await serveNext(String(req.params.id), req.playerId!));
  } catch (e) {
    handle(res, e);
  }
});

api.post('/runs/:id/answer', requirePlayer, rateLimit('answer', 30, 10), async (req: AuthedRequest, res) => {
  try {
    res.json(await submitAnswer(String(req.params.id), req.playerId!, Number(req.body?.index), String(req.body?.text ?? '')));
  } catch (e) {
    handle(res, e);
  }
});

api.post('/runs/:id/timeout', requirePlayer, rateLimit('answer', 30, 10), async (req: AuthedRequest, res) => {
  try {
    res.json(await reportTimeout(String(req.params.id), req.playerId!, Number(req.body?.index)));
  } catch (e) {
    handle(res, e);
  }
});

api.get('/runs/:id/summary', requirePlayer, async (req: AuthedRequest, res) => {
  try {
    res.json(await runSummary(String(req.params.id), req.playerId!));
  } catch (e) {
    handle(res, e);
  }
});

// ── Recurso al jurado ────────────────────────────────────────
api.post('/appeals', requirePlayer, rateLimit('appeal', 5, 5), async (req: AuthedRequest, res) => {
  const runId = String(req.body?.runId ?? '');
  const idx = Number(req.body?.index);
  if (!Number.isInteger(idx)) {
    res.status(400).json({ error: 'Índice no válido' });
    return;
  }
  const row = await db.one<{ question_id: string; answer: string; verdict: string }>(
    `SELECT ra.question_id, ra.answer, ra.verdict FROM run_answers ra JOIN runs r ON r.id = ra.run_id
     WHERE ra.run_id = ? AND ra.idx = ? AND r.player_id = ?`,
    runId,
    idx,
    req.playerId!,
  );
  if (!row || !row.answer) {
    res.status(404).json({ error: 'Respuesta no encontrada' });
    return;
  }
  const verdict = JSON.parse(row.verdict) as { evaluationId?: number };
  const inserted = await db.run(
    `INSERT INTO appeals (evaluation_id, player_id, run_id, idx, question_id, answer, comment, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`,
    verdict.evaluationId ?? null,
    req.playerId!,
    runId,
    idx,
    row.question_id,
    row.answer,
    String(req.body?.comment ?? '').slice(0, 200),
    Date.now(),
  );
  if (!inserted) {
    res.status(409).json({ error: 'Ya recurriste esta respuesta' });
    return;
  }
  if (verdict.evaluationId) await db.run('UPDATE evaluations SET flagged = 1 WHERE id = ?', verdict.evaluationId);
  res.json({ ok: true });
});

// ── Clasificaciones (solo datos reales) ──────────────────────
function board(rows: Array<{ player_id: string; name: string; character: string; score: number }>, me: string | undefined): LeaderboardEntry[] {
  return rows.map((r) => ({ name: r.name, character: asCharacter(r.character), score: r.score, isYou: r.player_id === me }));
}

api.get('/leaderboard/daily', requirePlayer, async (req: AuthedRequest, res) => {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.date)) ? String(req.query.date) : todayKey();
  const edition = asEdition(req.query.edition);
  const rows = await db.all<{ player_id: string; name: string; character: string; score: number }>(
    `SELECT r.player_id, p.name, r.character, r.score FROM runs r JOIN players p ON p.id = r.player_id
     WHERE r.mode = 'daily' AND r.ranked = 1 AND r.finished = 1 AND r.edition = ? AND r.date = ? AND p.banned = 0
     ORDER BY r.score DESC, r.finished_at ASC LIMIT 20`,
    edition,
    date,
  );
  const total = (await db.one<{ n: number; avg: number }>(
    `SELECT COUNT(*) AS n, COALESCE(AVG(r.score), 0) AS avg FROM runs r JOIN players p ON p.id = r.player_id
     WHERE r.mode = 'daily' AND r.ranked = 1 AND r.finished = 1 AND r.edition = ? AND r.date = ? AND p.banned = 0`,
    edition,
    date,
  ))!;
  res.json({ date, challengeNumber: challengeNumberFor(date), entries: board(rows, req.playerId), players: total.n, average: Math.round(total.avg) });
});

api.get('/leaderboard/endless', requirePlayer, async (req: AuthedRequest, res) => {
  const edition = asEdition(req.query.edition);
  // Mejor partida de cada jugador (con el personaje de esa partida).
  const rows = await db.all<{ player_id: string; name: string; character: string; score: number }>(
    `SELECT * FROM (
       SELECT DISTINCT ON (r.player_id) r.player_id, p.name, r.character, r.score
       FROM runs r JOIN players p ON p.id = r.player_id
       WHERE r.mode = 'endless' AND r.finished = 1 AND r.edition = ? AND p.banned = 0
       ORDER BY r.player_id, r.score DESC, r.finished_at ASC
     ) best ORDER BY score DESC LIMIT 20`,
    edition,
  );
  res.json({ entries: board(rows, req.playerId) });
});

// ── Archivo del terror ───────────────────────────────────────
api.get('/archive', requirePlayer, async (req: AuthedRequest, res) => {
  const edition = asEdition(req.query.edition);
  const dates = await archiveDates(60, edition);
  const oldest = dates.at(-1) ?? todayKey();
  const stats = await db.all<{ date: string; n: number; best: number; avg: number }>(
    `SELECT r.date, COUNT(*) AS n, MAX(r.score) AS best, AVG(r.score) AS avg FROM runs r JOIN players p ON p.id = r.player_id
     WHERE r.mode = 'daily' AND r.ranked = 1 AND r.finished = 1 AND r.edition = ? AND r.date >= ? AND p.banned = 0 GROUP BY r.date`,
    edition,
    oldest,
  );
  const mine = await db.all<{ date: string; mode: string; score: number }>(
    `SELECT date, mode, MAX(score) AS score FROM runs
     WHERE player_id = ? AND edition = ? AND date >= ? AND finished = 1 AND (mode = 'archive' OR (mode = 'daily' AND ranked = 1))
     GROUP BY date, mode`,
    req.playerId!,
    edition,
    oldest,
  );
  const byDate = new Map(stats.map((s) => [s.date, s]));
  res.json(
    dates.map((date) => {
      const s = byDate.get(date);
      return {
        date,
        challengeNumber: challengeNumberFor(date),
        players: s?.n ?? 0,
        best: s?.best ?? 0,
        average: Math.round(s?.avg ?? 0),
        yourScore: mine.find((m) => m.date === date && m.mode === 'daily')?.score ?? null,
        yourReplayBest: mine.find((m) => m.date === date && m.mode === 'archive')?.score ?? null,
      };
    }),
  );
});
