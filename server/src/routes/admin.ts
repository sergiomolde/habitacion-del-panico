import { Router } from 'express';
import { z } from 'zod';
import { asEdition, EDITION_IDS, normalizeAnswer, RARITY_BY_ID, todayKey, type RarityId } from '@hdp/shared';
import { db } from '../db.js';
import { PACKS, SEED_QUESTIONS } from '../data/questions.js';
import { config } from '../config.js';
import { aiEnabled } from '../judge/index.js';
import { estimateCostUsd } from '../judge/types.js';
import type { Judgment } from '../judge/types.js';
import { addDays, dailyQuestionIds } from '../game/daily.js';
import { allQuestions, invalidateQuestions } from '../game/questionsRepo.js';
import { multiplayerStats } from '../multiplayer.js';
import { allow, checkAdminPassword, clientIp, hashIp, issueAdminToken, requireAdmin } from '../security.js';

export const admin = Router();

admin.post('/login', async (req, res) => {
  if (!config.adminPassword) {
    res.status(503).json({ error: 'Panel desactivado: define ADMIN_PASSWORD en el servidor.' });
    return;
  }
  if (!(await allow(`admin-login:${hashIp(clientIp(req))}`, 0.33, 5))) {
    res.status(429).json({ error: 'Demasiados intentos. Espera unos minutos.' });
    return;
  }
  if (!checkAdminPassword(String(req.body?.password ?? ''))) {
    res.status(401).json({ error: 'Contraseña incorrecta' });
    return;
  }
  res.json({ token: issueAdminToken() });
});

admin.use(requireAdmin);

// ── Estadísticas ─────────────────────────────────────────────
type Usage = { model: string; i: number; o: number; cr: number; cw: number; n: number; ok: number };
const USAGE_SQL =
  'SELECT model, SUM(input_tokens) AS i, SUM(output_tokens) AS o, SUM(cache_read) AS cr, SUM(cache_write) AS cw, COUNT(*) AS n, SUM(ok) AS ok FROM ai_calls';

admin.get('/stats', async (_req, res) => {
  const today = todayKey();
  const metricsRows = await db.all<{ key: string; value: number }>('SELECT key, value FROM metrics WHERE day = ?', today);
  const metric = (key: string) => metricsRows.find((m) => m.key === key)?.value ?? 0;

  const usageRows = await db.all<Usage>(`${USAGE_SQL} WHERE day = ? GROUP BY model`, today);
  const totalRows = await db.all<Usage>(`${USAGE_SQL} GROUP BY model`);
  const cost = (rows: Usage[]) =>
    rows.reduce((s, r) => s + estimateCostUsd({ model: r.model, inputTokens: r.i, outputTokens: r.o, cacheRead: r.cr, cacheWrite: r.cw }), 0);
  const lat = (await db.one<{ p50: number | null; p95: number | null; max: number | null }>(
    `SELECT percentile_disc(0.5) WITHIN GROUP (ORDER BY latency_ms) AS p50,
            percentile_disc(0.95) WITHIN GROUP (ORDER BY latency_ms) AS p95, MAX(latency_ms) AS max
     FROM ai_calls WHERE day = ? AND ok = 1`,
    today,
  ))!;

  const cacheHits = metric('judge_cache');
  const aiJudged = metric('judge_ai');
  const localJudged = metric('judge_local');
  const prechecked = metric('judge_precheck');
  const judged = cacheHits + aiJudged + localJudged + prechecked;

  const from = addDays(today, -13);
  const runDays = await db.all<{ date: string; n: number; avg: number }>(
    "SELECT date, COUNT(*) AS n, AVG(score) AS avg FROM runs WHERE mode='daily' AND ranked=1 AND finished=1 AND date >= ? GROUP BY date",
    from,
  );
  const playerDays = await db.all<{ date: string; n: number }>(
    `SELECT to_char(to_timestamp(created_at / 1000.0) AT TIME ZONE 'Europe/Madrid', 'YYYY-MM-DD') AS date, COUNT(DISTINCT player_id) AS n
     FROM runs WHERE created_at >= ? GROUP BY 1`,
    Date.now() - 15 * 86_400_000,
  );
  const days: Array<{ date: string; runs: number; players: number; avg: number }> = [];
  for (let i = 13; i >= 0; i--) {
    const d = addDays(today, -i);
    const r = runDays.find((x) => x.date === d);
    days.push({ date: d, runs: r?.n ?? 0, players: playerDays.find((x) => x.date === d)?.n ?? 0, avg: Math.round(r?.avg ?? 0) });
  }

  const count = async (sql: string, ...args: unknown[]) => (await db.one<{ n: number }>(sql, ...args))!.n;
  res.json({
    today,
    aiEnabled: aiEnabled(),
    judgeModel: config.judgeModel,
    dailyCallLimit: config.judgeDailyCallLimit,
    players: await count('SELECT COUNT(*) AS n FROM players'),
    activeToday: await count('SELECT COUNT(*) AS n FROM players WHERE last_seen > ?', Date.now() - 86_400_000),
    runsByMode: await db.all('SELECT mode, COUNT(*) AS n, SUM(finished) AS finished FROM runs GROUP BY mode'),
    questions: await db.one('SELECT COUNT(*) AS n, SUM(active) AS a FROM questions'),
    cachedEvaluations: await count('SELECT COUNT(*) AS n FROM evaluations'),
    pendingAppeals: await count("SELECT COUNT(*) AS n FROM appeals WHERE status = 'pendiente'"),
    judge: {
      today: { judged, cacheHits, aiJudged, localJudged, prechecked, aiErrors: metric('judge_ai_error'), budgetExhausted: metric('judge_budget_exhausted') },
      cacheHitRate: judged ? cacheHits / judged : 0,
      aiCallsToday: usageRows.reduce((s, r) => s + r.n, 0),
      costTodayUsd: cost(usageRows),
      costTotalUsd: cost(totalRows),
      usageToday: usageRows,
      latencyMs: lat,
    },
    multiplayer: await multiplayerStats(),
    days,
  });
});

// ── Preguntas ────────────────────────────────────────────────
const QuestionInput = z.object({
  id: z.string().regex(/^[a-z0-9_-]{2,24}$/).optional(),
  text: z.string().min(5).max(200),
  type: z.enum(['objetiva', 'creativa', 'hipotetica', 'absurda']),
  pack: z.string().min(1),
  difficulty: z.number().int().min(1).max(3),
  notes: z.string().max(600).default(''),
  obvious: z.array(z.string().max(80)).max(30).default([]),
  accepted: z.array(z.string().max(200)).max(200).default([]),
  active: z.boolean().default(true),
});
const issues = (e: z.ZodError) => e.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');

admin.get('/questions', async (_req, res) => {
  const usage = await db.all<{ question_id: string; n: number }>('SELECT question_id, COUNT(*) AS n FROM run_answers GROUP BY question_id');
  const used = new Map(usage.map((u) => [u.question_id, u.n]));
  invalidateQuestions();
  res.json((await allQuestions()).map((q) => ({ ...q, timesAnswered: used.get(q.id) ?? 0 })));
});

admin.post('/questions', async (req, res) => {
  const parsed = QuestionInput.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: issues(parsed.error) });
    return;
  }
  const q = parsed.data;
  const id = q.id ?? `c${Date.now().toString(36)}`;
  const now = Date.now();
  const n = await db.run(
    `INSERT INTO questions (id, text, type, pack, difficulty, notes, obvious, accepted, active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING`,
    id, q.text, q.type, q.pack, q.difficulty, q.notes, JSON.stringify(q.obvious), JSON.stringify(q.accepted), q.active ? 1 : 0, now, now,
  );
  if (!n) {
    res.status(409).json({ error: 'Ya existe una pregunta con ese id' });
    return;
  }
  invalidateQuestions();
  res.json({ id });
});

admin.put('/questions/:id', async (req, res) => {
  const parsed = QuestionInput.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: issues(parsed.error) });
    return;
  }
  const q = parsed.data;
  const id = String(req.params.id);
  const n = await db.run(
    'UPDATE questions SET text=?, type=?, pack=?, difficulty=?, notes=?, obvious=?, accepted=?, active=?, updated_at=? WHERE id=?',
    q.text, q.type, q.pack, q.difficulty, q.notes, JSON.stringify(q.obvious), JSON.stringify(q.accepted), q.active ? 1 : 0, Date.now(), id,
  );
  if (!n) {
    res.status(404).json({ error: 'No existe' });
    return;
  }
  // El enunciado cambió: las evaluaciones antiguas podrían no servir.
  await db.run('DELETE FROM evaluations WHERE question_id = ? AND override = 0', id);
  invalidateQuestions();
  res.json({ ok: true });
});

admin.delete('/questions/:id', async (req, res) => {
  const id = String(req.params.id);
  const used = await db.one('SELECT 1 FROM run_answers WHERE question_id = ? LIMIT 1', id);
  const scheduled = (await db.all<{ question_ids: string }>('SELECT question_ids FROM daily_schedule')).some((r) =>
    (JSON.parse(r.question_ids) as string[]).includes(id),
  );
  invalidateQuestions();
  // Las de la semilla se desactivan: si se borrasen, volverían en el siguiente arranque.
  if (used || scheduled || SEED_QUESTIONS.some((s) => s.id === id)) {
    // Conservar la integridad del archivo: se desactiva en lugar de borrar.
    await db.run('UPDATE questions SET active = 0, updated_at = ? WHERE id = ?', Date.now(), id);
    res.json({ ok: true, deactivated: true });
    return;
  }
  await db.run('DELETE FROM questions WHERE id = ?', id);
  await db.run('DELETE FROM evaluations WHERE question_id = ?', id);
  res.json({ ok: true, deleted: true });
});

// ── Packs ────────────────────────────────────────────────────
const PackInput = z.object({
  id: z.string().regex(/^[a-z0-9-]{2,24}$/),
  name: z.string().min(2).max(40),
  description: z.string().max(140).default(''),
  icon: z.string().max(20).default('film'),
  active: z.boolean().default(true),
  sort: z.number().int().default(0),
  // «global» no es una versión con packs propios: mezcla los de las demás.
  edition: z.enum(EDITION_IDS.filter((e) => e !== 'global') as [string, ...string[]]).default('terror'),
});

admin.get('/packs', async (_req, res) => {
  res.json(await db.all('SELECT p.*, (SELECT COUNT(*) FROM questions q WHERE q.pack = p.id) AS questions FROM packs p ORDER BY sort, name'));
});

admin.put('/packs/:id', async (req, res) => {
  const parsed = PackInput.safeParse({ ...req.body, id: req.params.id });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues.map((i) => i.message).join('; ') });
    return;
  }
  const p = parsed.data;
  await db.run(
    `INSERT INTO packs (id, name, description, icon, active, sort, edition) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET name=excluded.name, description=excluded.description, icon=excluded.icon, active=excluded.active,
       sort=excluded.sort, edition=excluded.edition`,
    p.id, p.name, p.description, p.icon, p.active ? 1 : 0, p.sort, p.edition,
  );
  invalidateQuestions(); // la versión de las preguntas sale de su pack
  res.json({ ok: true });
});

admin.delete('/packs/:id', async (req, res) => {
  const id = String(req.params.id);
  const n = (await db.one<{ n: number }>('SELECT COUNT(*) AS n FROM questions WHERE pack = ?', id))!.n;
  if (n > 0) {
    res.status(409).json({ error: `El pack tiene ${n} preguntas. Muévelas o desactiva el pack.` });
    return;
  }
  // Los de la semilla se desactivan: si se borrasen, volverían en el siguiente arranque.
  if (PACKS.some((p) => p.id === id)) await db.run('UPDATE packs SET active = 0 WHERE id = ?', id);
  else await db.run('DELETE FROM packs WHERE id = ?', id);
  res.json({ ok: true });
});

// ── Programación de desafíos diarios ─────────────────────────
const dailyPlayed = async (date: string, edition: string) =>
  (await db.one<{ n: number }>("SELECT COUNT(*) AS n FROM runs WHERE date = ? AND edition = ? AND mode = 'daily'", date, edition))!.n;

admin.get('/schedule', async (req, res) => {
  const edition = asEdition(req.query.edition);
  const today = todayKey();
  const from = addDays(today, -7);
  const to = addDays(today, 14);
  const rows = await db.all<{ date: string; question_ids: string; created_by: string }>(
    'SELECT date, question_ids, created_by FROM daily_schedule WHERE edition = ? AND date BETWEEN ? AND ?', edition, from, to,
  );
  const played = await db.all<{ date: string; n: number }>(
    "SELECT date, COUNT(*) AS n FROM runs WHERE mode = 'daily' AND edition = ? AND date BETWEEN ? AND ? GROUP BY date", edition, from, to,
  );
  const out = [];
  for (let i = -7; i <= 14; i++) {
    const date = addDays(today, i);
    const row = rows.find((r) => r.date === date);
    out.push({
      date,
      questionIds: row ? (JSON.parse(row.question_ids) as string[]) : null,
      createdBy: row?.created_by ?? null,
      played: played.find((p) => p.date === date)?.n ?? 0,
    });
  }
  res.json(out);
});

admin.put('/schedule/:date', async (req, res) => {
  const date = String(req.params.date);
  const edition = asEdition(req.query.edition);
  const ids = z.array(z.string()).length(7).safeParse(req.body?.questionIds);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !ids.success) {
    res.status(400).json({ error: 'Se necesitan exactamente 7 preguntas y una fecha válida' });
    return;
  }
  if ((await dailyPlayed(date, edition)) > 0) {
    res.status(409).json({ error: 'Ese desafío ya tiene partidas: no se puede cambiar sin romper la clasificación.' });
    return;
  }
  const existing = new Set((await db.all<{ id: string }>('SELECT id FROM questions WHERE id = ANY(?)', ids.data)).map((r) => r.id));
  const missing = ids.data.filter((id) => !existing.has(id));
  if (missing.length) {
    res.status(400).json({ error: `No existen: ${missing.join(', ')}` });
    return;
  }
  await db.run(
    `INSERT INTO daily_schedule (edition, date, question_ids, created_by, created_at) VALUES (?, ?, ?, 'admin', ?)
     ON CONFLICT (edition, date) DO UPDATE SET question_ids = excluded.question_ids, created_by = 'admin', created_at = excluded.created_at`,
    edition, date, JSON.stringify(ids.data), Date.now(),
  );
  res.json({ ok: true });
});

admin.post('/schedule/:date/generate', async (req, res) => {
  const date = String(req.params.date);
  const edition = asEdition(req.query.edition);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    res.status(400).json({ error: 'Fecha no válida' });
    return;
  }
  if ((await dailyPlayed(date, edition)) > 0) {
    res.status(409).json({ error: 'Ese desafío ya tiene partidas.' });
    return;
  }
  await db.run('DELETE FROM daily_schedule WHERE edition = ? AND date = ?', edition, date);
  res.json({ questionIds: await dailyQuestionIds(date, edition) });
});

// ── Evaluaciones de la IA ────────────────────────────────────
admin.get('/evaluations', async (req, res) => {
  const filter = String(req.query.filter ?? 'flagged');
  const q = String(req.query.q ?? '').trim();
  const where: string[] = [];
  const args: string[] = [];
  if (filter === 'flagged') where.push('e.flagged = 1');
  if (filter === 'invalid') where.push("(e.result::jsonb ->> 'isValid') = 'false'");
  if (filter === 'top') where.push("(e.result::jsonb ->> 'rarity') IN ('fuera', 'habitante')");
  if (filter === 'override') where.push('e.override = 1');
  if (q) {
    where.push('(e.sample_answer ILIKE ? OR qu.text ILIKE ?)');
    args.push(`%${q}%`, `%${q}%`);
  }
  const rows = await db.all<Record<string, unknown> & { result: string }>(
    `SELECT e.id, e.question_id, qu.text AS question, e.sample_answer, e.result, e.source, e.model, e.override, e.flagged, e.hits, e.updated_at
     FROM evaluations e LEFT JOIN questions qu ON qu.id = e.question_id
     ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY e.updated_at DESC LIMIT 200`,
    ...args,
  );
  res.json(rows.map((r) => ({ ...r, result: JSON.parse(r.result) as Judgment })));
});

admin.patch('/evaluations/:id', async (req, res) => {
  const id = Number(req.params.id);
  const row = Number.isInteger(id) ? await db.one<{ result: string }>('SELECT result FROM evaluations WHERE id = ?', id) : undefined;
  if (!row) {
    res.status(404).json({ error: 'No existe' });
    return;
  }
  const j = JSON.parse(row.result) as Judgment;
  const body = req.body ?? {};
  if (typeof body.isValid === 'boolean') {
    j.isValid = body.isValid;
    j.invalidReason = body.isValid ? '' : j.invalidReason || 'fuera_de_tema';
  }
  if (typeof body.rarity === 'string' && body.rarity in RARITY_BY_ID) j.rarity = body.rarity as RarityId;
  if (typeof body.explanation === 'string' && body.explanation.trim()) j.explanation = body.explanation.trim().slice(0, 180);
  if (typeof body.canonical === 'string' && body.canonical.trim()) j.canonical = body.canonical.trim().toLowerCase().slice(0, 60);
  const override = body.reviewedOnly ? 0 : 1;
  await db.run(
    'UPDATE evaluations SET result = ?, override = GREATEST(override, ?), flagged = 0, updated_at = ? WHERE id = ?',
    JSON.stringify(j), override, Date.now(), id,
  );
  res.json({ ok: true, result: j });
});

admin.delete('/evaluations/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isInteger(id)) await db.run('DELETE FROM evaluations WHERE id = ?', id);
  res.json({ ok: true });
});

// ── Recursos de jugadores ────────────────────────────────────
admin.get('/appeals', async (req, res) => {
  const status = String(req.query.status ?? 'pendiente');
  res.json(
    await db.all(
      `SELECT a.*, q.text AS question, p.name AS player_name FROM appeals a
       LEFT JOIN questions q ON q.id = a.question_id LEFT JOIN players p ON p.id = a.player_id
       WHERE a.status = ? ORDER BY a.created_at DESC LIMIT 200`,
      status,
    ),
  );
});

admin.patch('/appeals/:id', async (req, res) => {
  const status = ['aceptado', 'rechazado', 'pendiente'].includes(req.body?.status) ? req.body.status : 'rechazado';
  const id = Number(req.params.id);
  const rarity = typeof req.body?.rarity === 'string' && req.body.rarity in RARITY_BY_ID ? (req.body.rarity as RarityId) : null;
  if (!Number.isInteger(id)) {
    res.status(404).json({ error: 'No existe' });
    return;
  }
  if (status !== 'aceptado' || !rarity) {
    await db.run('UPDATE appeals SET status = ? WHERE id = ?', status, id);
    res.json({ ok: true });
    return;
  }
  // Aceptar con categoría: corrige el veredicto para el futuro y paga la diferencia en esa partida.
  const result = await db.tx(async (t) => {
    const a = await t.one<{ run_id: string; idx: number; question_id: string; answer: string }>(
      'SELECT run_id, idx, question_id, answer FROM appeals WHERE id = ?', id,
    );
    if (!a) return null;
    const qt = (await t.one<{ type: Judgment['questionType'] }>('SELECT type FROM questions WHERE id = ?', a.question_id))?.type ?? 'creativa';
    const r = RARITY_BY_ID[rarity];
    const norm = normalizeAnswer(a.answer) || a.answer.toLowerCase();
    const explanation = 'El jurado humano ha revisado esta respuesta y la da por buena.';
    const j: Judgment = {
      questionType: qt, isValid: true, invalidReason: '', canonical: norm.slice(0, 60),
      originality: Math.min(100, r.tier * 17), rarity, explanation, weird: false,
    };
    const now = Date.now();
    const ev = await t.one<{ id: number }>(
      `INSERT INTO evaluations (question_id, norm_answer, sample_answer, result, source, model, override, flagged, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'manual', NULL, 1, 0, ?, ?)
       ON CONFLICT (question_id, norm_answer) DO UPDATE SET result = excluded.result, override = 1, flagged = 0, updated_at = excluded.updated_at
       RETURNING id`,
      a.question_id, norm, a.answer, JSON.stringify(j), now, now,
    );
    const ans = await t.one<{ verdict: string; points: number }>('SELECT verdict, points FROM run_answers WHERE run_id = ? AND idx = ? FOR UPDATE', a.run_id, a.idx);
    let delta = 0;
    if (ans) {
      delta = r.points - ans.points;
      const v = { ...JSON.parse(ans.verdict), isValid: true, rarity, points: r.points, flags: [], explanation, evaluationId: ev?.id };
      await t.run('UPDATE run_answers SET verdict = ?, points = ? WHERE run_id = ? AND idx = ?', JSON.stringify(v), r.points, a.run_id, a.idx);
      await t.run('UPDATE runs SET score = score + ? WHERE id = ?', delta, a.run_id);
    }
    await t.run('UPDATE appeals SET status = ?, evaluation_id = ? WHERE id = ?', 'aceptado', ev?.id ?? null, id);
    return { delta };
  });
  if (!result) {
    res.status(404).json({ error: 'No existe' });
    return;
  }
  res.json({ ok: true, ...result });
});

// ── Jugadores ────────────────────────────────────────────────
admin.get('/players', async (req, res) => {
  const q = String(req.query.q ?? '').trim();
  res.json(
    await db.all(
      `SELECT p.id, p.name, p.character, p.banned, p.created_at, p.last_seen,
        (SELECT COUNT(*) FROM runs r WHERE r.player_id = p.id AND r.finished = 1) AS games,
        (SELECT MAX(score) FROM runs r WHERE r.player_id = p.id AND r.mode = 'daily') AS best_daily
       FROM players p ${q ? 'WHERE p.name ILIKE ? OR p.id LIKE ?' : ''} ORDER BY p.last_seen DESC LIMIT 200`,
      ...(q ? [`%${q}%`, `${q}%`] : []),
    ),
  );
});

admin.patch('/players/:id', async (req, res) => {
  const id = String(req.params.id);
  if (typeof req.body?.banned === 'boolean') await db.run('UPDATE players SET banned = ? WHERE id = ?', req.body.banned ? 1 : 0, id);
  if (typeof req.body?.name === 'string') await db.run('UPDATE players SET name = ? WHERE id = ?', req.body.name.slice(0, 16) || 'Anónimo', id);
  res.json({ ok: true });
});

admin.get('/answers/:runId', async (req, res) => {
  res.json(await db.all('SELECT * FROM run_answers WHERE run_id = ? ORDER BY idx', String(req.params.runId)));
});
