import crypto from 'node:crypto';
import {
  ENDLESS_LIVES,
  MAX_ANSWER_LENGTH,
  NETWORK_GRACE_MS,
  QUESTIONS_PER_RUN,
  SECONDS_PER_QUESTION,
  challengeNumberFor,
  phaseForQuestion,
  todayKey,
  type AnswerResponse,
  type CharacterId,
  type EditionId,
  type GameMode,
  type RunStartResponse,
  type RunSummary,
  type ServedQuestion,
  type Verdict,
} from '@hdp/shared';
import { db } from '../db.js';
import { judgeAnswer } from '../judge/index.js';
import { dailyQuestionIds, pickBalanced, seededRng } from './daily.js';
import { activeQuestions, getQuestion, toPublic } from './questionsRepo.js';

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

interface RunRow {
  id: string;
  player_id: string;
  mode: GameMode;
  edition: EditionId;
  date: string | null;
  pack_id: string | null;
  character: string;
  question_ids: string;
  current_index: number;
  served_at: number | null;
  deadline: number | null;
  pending_index: number | null;
  pending_since: number | null;
  score: number;
  lives: number | null;
  finished: number;
  ranked: number;
}

const QUESTION_MS = SECONDS_PER_QUESTION * 1000;
/** Un cerrojo de evaluación más antiguo que esto se considera abandonado (la función murió). */
const PENDING_STALE_MS = 30_000;

const getRun = (id: string) => db.one<RunRow>('SELECT * FROM runs WHERE id = ?', id);
const answeredCount = async (id: string) =>
  (await db.one<{ n: number }>('SELECT COUNT(*) AS n FROM run_answers WHERE run_id = ?', id))!.n;

async function loadRun(runId: string, playerId: string): Promise<RunRow> {
  const run = await getRun(runId);
  if (!run || run.player_id !== playerId) throw new HttpError(404, 'Partida no encontrada');
  return run;
}

function isPending(run: RunRow, idx: number, now: number) {
  return run.pending_index === idx && run.pending_since !== null && now - run.pending_since < PENDING_STALE_MS;
}

function totalFor(run: RunRow): number | null {
  return run.mode === 'endless' ? null : QUESTIONS_PER_RUN;
}

function startResponse(run: RunRow): RunStartResponse {
  return {
    runId: run.id,
    mode: run.mode,
    edition: run.edition,
    total: totalFor(run),
    lives: run.lives,
    date: run.date ?? undefined,
    challengeNumber: run.date ? challengeNumberFor(run.date) : undefined,
    packId: run.pack_id ?? undefined,
    ranked: run.ranked === 1,
  };
}

export async function startRun(
  playerId: string,
  mode: GameMode,
  character: CharacterId,
  opts: { packId?: string; date?: string; edition?: EditionId },
): Promise<RunStartResponse> {
  let edition: EditionId = opts.edition ?? 'terror';
  const today = todayKey();
  const now = Date.now();
  let questionIds: string[] = [];
  let date: string | null = null;
  let packId: string | null = null;
  let ranked = 0;
  let lives: number | null = null;

  const findDaily = () =>
    db.one<RunRow>(
      "SELECT * FROM runs WHERE player_id = ? AND edition = ? AND date = ? AND mode = 'daily' AND ranked = 1",
      playerId,
      edition,
      today,
    );

  if (mode === 'daily') {
    date = today;
    const existing = await findDaily();
    if (existing) {
      if (existing.finished) throw new HttpError(409, 'Ya has jugado la habitación de hoy. Vuelve mañana… si te atreves.');
      return startResponse(existing); // reanudar (mismo temporizador, sin trampas)
    }
    questionIds = await dailyQuestionIds(today, edition);
    ranked = 1;
  } else if (mode === 'archive') {
    if (!opts.date || !/^\d{4}-\d{2}-\d{2}$/.test(opts.date) || opts.date >= today || challengeNumberFor(opts.date) < 1) {
      throw new HttpError(400, 'Fecha de archivo no válida');
    }
    date = opts.date;
    questionIds = await dailyQuestionIds(date, edition);
  } else if (mode === 'pack') {
    const pool = opts.packId ? await activeQuestions({ pack: opts.packId }) : [];
    if (pool.length < QUESTIONS_PER_RUN) throw new HttpError(400, 'Este pack todavía no tiene suficientes preguntas');
    edition = pool[0]!.edition; // el pack manda
    packId = opts.packId ?? null;
    const rng = seededRng(`${playerId}-${now}`);
    // En un pack no se puede equilibrar por pack: barajamos respetando la curva de dificultad.
    questionIds = pool
      .map((q) => ({ q, r: rng() + q.difficulty }))
      .sort((a, b) => a.r - b.r)
      .slice(0, QUESTIONS_PER_RUN)
      .map((x) => x.q.id);
  } else if (mode === 'endless') {
    lives = ENDLESS_LIVES;
    questionIds = [];
  } else {
    throw new HttpError(400, 'Modo no válido');
  }

  const id = crypto.randomUUID();
  // El índice único (jugador, fecha) de las diarias clasificatorias impide dos partidas aunque lleguen a la vez.
  const inserted = await db.one<RunRow>(
    `INSERT INTO runs (id, player_id, mode, edition, date, pack_id, character, question_ids, lives, ranked, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING *`,
    id,
    playerId,
    mode,
    edition,
    date,
    packId,
    character,
    JSON.stringify(questionIds),
    lives,
    ranked,
    now,
  );
  if (inserted) return startResponse(inserted);
  const existing = mode === 'daily' ? await findDaily() : undefined;
  if (!existing) throw new HttpError(409, 'No se pudo crear la partida');
  if (existing.finished) throw new HttpError(409, 'Ya has jugado la habitación de hoy. Vuelve mañana… si te atreves.');
  return startResponse(existing);
}

async function nextEndlessQuestion(run: RunRow, used: string[]): Promise<string> {
  const idx = used.length;
  const wantDiff = Math.min(3, 1 + Math.floor(idx / 4));
  const usedSet = new Set(used);
  const all = await activeQuestions({ edition: run.edition });
  let pool = all.filter((q) => !usedSet.has(q.id));
  if (pool.length === 0) pool = all;
  const prevType = used.length ? (await getQuestion(used[used.length - 1]!))?.type : undefined;
  const rng = seededRng(`${run.id}-${idx}`);
  const pick = pickBalanced(
    pool.filter((q) => q.type !== prevType || q.type === 'absurda'),
    `${run.id}-${idx}-${rng()}`,
    new Set(),
    1,
  )[0];
  const preferred = pool.filter((q) => q.difficulty === wantDiff && q.type !== prevType);
  const chosen = preferred.length ? preferred[Math.floor(rng() * preferred.length)]! : pick ?? pool[0]!;
  return chosen.id;
}

async function recordTimeout(run: RunRow, idx: number, now: number) {
  const ids = JSON.parse(run.question_ids) as string[];
  const verdict: Verdict = {
    isValid: false,
    answerType: (await getQuestion(ids[idx]!))?.type ?? 'creativa',
    canonical: '',
    rarity: 'victima',
    points: 0,
    originality: 0,
    explanation: 'Se acabó el tiempo. En las películas, dudar es lo que te mata.',
    flags: ['tiempo'],
    source: 'local',
    timedOut: true,
  };
  return finalizeAnswer(run.id, idx, '', verdict, QUESTION_MS, now);
}

/**
 * Registra la respuesta y suma los puntos en UNA transacción. La clave primaria (partida, índice)
 * garantiza que una pregunta solo puntúa una vez, aunque lleguen dos peticiones a la vez.
 */
async function finalizeAnswer(runId: string, idx: number, answer: string, verdict: Verdict, elapsedMs: number, now: number): Promise<AnswerResponse> {
  return db.tx(async (t) => {
    const run = (await t.one<RunRow>('SELECT * FROM runs WHERE id = ? FOR UPDATE', runId))!;
    if (run.finished) throw new HttpError(409, 'La partida ha terminado');
    const ids = JSON.parse(run.question_ids) as string[];
    const inserted = await t.run(
      `INSERT INTO run_answers (run_id, idx, question_id, answer, verdict, points, elapsed_ms, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`,
      run.id,
      idx,
      ids[idx]!,
      answer,
      JSON.stringify(verdict),
      verdict.points,
      elapsedMs,
      now,
    );
    if (!inserted) throw new HttpError(409, 'Respuesta ya enviada');
    const score = run.score + verdict.points;
    let lives = run.lives;
    if (run.mode === 'endless' && !verdict.isValid) lives = Math.max(0, (lives ?? 0) - 1);
    const total = totalFor(run);
    const finished = (total !== null && idx >= total - 1) || (lives !== null && lives <= 0);
    await t.run(
      `UPDATE runs SET score = ?, lives = ?, finished = ?, finished_at = ?, served_at = NULL, deadline = NULL,
         pending_index = NULL, pending_since = NULL WHERE id = ?`,
      score,
      lives,
      finished ? 1 : 0,
      finished ? now : null,
      run.id,
    );
    return { verdict, score, lives, finished };
  });
}

/** Sirve la pregunta actual o la siguiente. El servidor fija el plazo: recargar no reinicia el reloj. */
export async function serveNext(runId: string, playerId: string): Promise<ServedQuestion> {
  let run = await loadRun(runId, playerId);
  if (run.finished) throw new HttpError(409, 'La partida ha terminado');
  const now = Date.now();
  let answered = await answeredCount(run.id);

  // Pregunta servida y sin responder
  if (run.current_index >= 0 && answered === run.current_index && run.deadline !== null) {
    if (now <= run.deadline + NETWORK_GRACE_MS || isPending(run, run.current_index, now)) {
      return buildServed(run, run.current_index, run.deadline, now);
    }
    try {
      const r = await recordTimeout(run, run.current_index, now);
      if (r.finished) throw new HttpError(409, 'La partida ha terminado');
    } catch (e) {
      if (!(e instanceof HttpError) || e.message !== 'Respuesta ya enviada') throw e;
    }
    run = (await getRun(run.id))!;
    if (run.finished) throw new HttpError(409, 'La partida ha terminado');
    answered = await answeredCount(run.id);
  }

  const idx = answered;
  const total = totalFor(run);
  if (total !== null && idx >= total) throw new HttpError(409, 'La partida ha terminado');
  const ids = JSON.parse(run.question_ids) as string[];
  if (run.mode === 'endless' && ids.length <= idx) {
    ids.push(await nextEndlessQuestion(run, ids));
  }
  const deadline = now + QUESTION_MS;
  // Condicionado al estado leído: si otra petición sirvió la pregunta antes, se devuelve la suya.
  const updated = await db.one<RunRow>(
    `UPDATE runs SET current_index = ?, served_at = ?, deadline = ?, question_ids = ?
     WHERE id = ? AND current_index = ? AND deadline IS NOT DISTINCT FROM ? RETURNING *`,
    idx,
    now,
    deadline,
    JSON.stringify(ids),
    run.id,
    run.current_index,
    run.deadline,
  );
  if (!updated) {
    const fresh = (await getRun(run.id))!;
    if (fresh.deadline === null || fresh.finished) throw new HttpError(409, 'Esa pregunta no está activa');
    return buildServed(fresh, fresh.current_index, fresh.deadline, now);
  }
  return buildServed(updated, idx, deadline, now);
}

async function buildServed(run: RunRow, idx: number, deadline: number, now: number): Promise<ServedQuestion> {
  const ids = JSON.parse(run.question_ids) as string[];
  const q = await getQuestion(ids[idx]!);
  if (!q) throw new HttpError(500, 'Pregunta no encontrada');
  return {
    index: idx,
    question: toPublic(q),
    deadline,
    serverNow: now,
    phase: phaseForQuestion(idx, run.mode === 'endless' ? 999 : QUESTIONS_PER_RUN, run.edition),
  };
}

export async function submitAnswer(runId: string, playerId: string, index: number, rawText: string): Promise<AnswerResponse & { elapsedMs: number }> {
  const now = Date.now();
  const run = await loadRun(runId, playerId);
  if (run.finished) throw new HttpError(409, 'La partida ha terminado');
  if (index !== run.current_index || run.served_at === null || run.deadline === null) {
    throw new HttpError(409, 'Esa pregunta no está activa');
  }
  if (await db.one('SELECT 1 FROM run_answers WHERE run_id = ? AND idx = ?', run.id, index)) {
    throw new HttpError(409, 'Respuesta ya enviada');
  }

  const elapsedMs = now - run.served_at;
  if (now > run.deadline + NETWORK_GRACE_MS) {
    if (isPending(run, index, now)) throw new HttpError(409, 'Respuesta ya enviada');
    return { ...(await recordTimeout(run, index, now)), elapsedMs: QUESTION_MS };
  }

  const text = String(rawText ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, MAX_ANSWER_LENGTH);
  if (!text) return { ...(await recordTimeout(run, index, now)), elapsedMs };

  // Cerrojo atómico entre instancias: solo una petición por pregunta llega al jurado.
  const claimed = await db.run(
    `UPDATE runs SET pending_index = ?, pending_since = ?
     WHERE id = ? AND finished = 0 AND current_index = ? AND deadline IS NOT NULL
       AND (pending_index IS NULL OR pending_index <> ? OR pending_since < ?)`,
    index,
    now,
    run.id,
    index,
    index,
    now - PENDING_STALE_MS,
  );
  if (!claimed) throw new HttpError(409, 'Respuesta ya enviada');

  try {
    const ids = JSON.parse(run.question_ids) as string[];
    const q = await getQuestion(ids[index]!);
    if (!q) throw new HttpError(500, 'Pregunta no encontrada');
    // Solo cuentan para la rareza las partidas «primeras»: diaria, noche sin fin y packs (no repeticiones de archivo).
    const verdict = await judgeAnswer(q, text, { countForRarity: run.mode !== 'archive' });
    return { ...(await finalizeAnswer(run.id, index, text, verdict, elapsedMs, Date.now())), elapsedMs };
  } catch (e) {
    // Liberar el cerrojo si algo falló antes de registrar la respuesta.
    await db
      .run('UPDATE runs SET pending_index = NULL, pending_since = NULL WHERE id = ? AND pending_index = ? AND pending_since = ?', run.id, index, now)
      .catch(() => {});
    throw e;
  }
}

export async function reportTimeout(runId: string, playerId: string, index: number): Promise<AnswerResponse> {
  const run = await loadRun(runId, playerId);
  if (run.finished) throw new HttpError(409, 'La partida ha terminado');
  if (index !== run.current_index || run.deadline === null) throw new HttpError(409, 'Esa pregunta no está activa');
  if (isPending(run, index, Date.now())) throw new HttpError(409, 'Respuesta ya enviada');
  // El cliente no puede «adelantar» el tiempo: solo se acepta si de verdad ha vencido (con 1 s de margen de reloj).
  if (Date.now() < run.deadline - 1000) throw new HttpError(409, 'Todavía queda tiempo');
  return recordTimeout(run, index, Date.now());
}

export async function runSummary(runId: string, playerId: string): Promise<RunSummary> {
  const run = await loadRun(runId, playerId);
  const rows = await db.all<{ idx: number; question_id: string; answer: string; verdict: string }>(
    'SELECT idx, question_id, answer, verdict FROM run_answers WHERE run_id = ? ORDER BY idx',
    run.id,
  );
  let position: number | null = null;
  let totalPlayers: number | undefined;
  if (run.mode === 'daily' && run.ranked && run.finished) {
    const r = (await db.one<{ better: number; total: number }>(
      `SELECT COUNT(*) FILTER (WHERE r.score > ?) AS better, COUNT(*) AS total
       FROM runs r JOIN players p ON p.id = r.player_id
       WHERE r.mode = 'daily' AND r.ranked = 1 AND r.finished = 1 AND r.edition = ? AND r.date = ? AND p.banned = 0`,
      run.score,
      run.edition,
      run.date,
    ))!;
    position = r.better + 1;
    totalPlayers = r.total;
  }
  const answers = [];
  for (const r of rows) {
    answers.push({
      index: r.idx,
      question: (await getQuestion(r.question_id))?.text ?? '',
      answer: r.answer,
      verdict: JSON.parse(r.verdict) as Verdict,
    });
  }
  return {
    runId: run.id,
    mode: run.mode,
    edition: run.edition,
    score: run.score,
    ranked: run.ranked === 1,
    date: run.date ?? undefined,
    challengeNumber: run.date ? challengeNumberFor(run.date) : undefined,
    packId: run.pack_id ?? undefined,
    position,
    totalPlayers,
    answers,
  };
}

export async function dailyStatus(playerId: string, edition: EditionId = 'terror') {
  const today = todayKey();
  const run = await db.one<{ id: string; finished: number; score: number }>(
    "SELECT id, finished, score FROM runs WHERE player_id = ? AND edition = ? AND date = ? AND mode = 'daily' AND ranked = 1",
    playerId,
    edition,
    today,
  );
  return {
    date: today,
    challengeNumber: challengeNumberFor(today),
    played: !!run?.finished,
    inProgress: !!run && !run.finished,
    runId: run?.id ?? null,
    score: run?.finished ? run.score : null,
  };
}
