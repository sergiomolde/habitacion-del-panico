import { QUESTIONS_PER_RUN, challengeNumberFor, todayKey, type EditionId, type QuestionType } from '@hdp/shared';
import { db } from '../db.js';
import { activeQuestions, type QuestionRow } from './questionsRepo.js';

export function seededRng(seedText: string) {
  let h = 1779033703 ^ seedText.length;
  for (let i = 0; i < seedText.length; i++) {
    h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Curva de dificultad por estancia: empieza suave, termina en la habitación del pánico. */
const DIFFICULTY_CURVE: Array<1 | 2 | 3> = [1, 1, 2, 2, 2, 3, 3];

/**
 * Elige 7 preguntas con personalidad:
 * - máx. 3 objetivas y mín. 3 de creatividad/absurdo/hipótesis,
 * - nunca dos objetivas seguidas («no quiero siete "Nombra una película…"»),
 * - máx. 2 de un mismo pack, dificultad creciente,
 * - si mezcla versiones (Global), máx. 3 de una misma versión,
 * - sin repetir preguntas de los últimos días.
 */
export function pickBalanced(pool: QuestionRow[], seed: string, exclude: Set<string>, count = QUESTIONS_PER_RUN): QuestionRow[] {
  const rng = seededRng(seed);
  let candidates = shuffle(pool.filter((q) => !exclude.has(q.id)), rng);
  if (candidates.length < count * 2) candidates = shuffle(pool, rng);

  const picked: QuestionRow[] = [];
  const typeCount: Record<QuestionType, number> = { objetiva: 0, creativa: 0, hipotetica: 0, absurda: 0 };
  const packCount = new Map<string, number>();
  const editionCount = new Map<string, number>();
  const mixed = new Set(pool.map((q) => q.edition)).size > 1;

  for (let slot = 0; slot < count; slot++) {
    const wantDiff = DIFFICULTY_CURVE[Math.min(slot, DIFFICULTY_CURVE.length - 1)]!;
    const prev = picked[picked.length - 1];
    const remainingSlots = count - slot;
    const nonObjNeeded = Math.max(0, 3 - (typeCount.creativa + typeCount.absurda + typeCount.hipotetica));
    const ok = (q: QuestionRow, strictDiff: boolean) => {
      if (picked.includes(q)) return false;
      if (q.type === 'objetiva' && (typeCount.objetiva >= 3 || prev?.type === 'objetiva')) return false;
      if (q.type === 'objetiva' && nonObjNeeded >= remainingSlots) return false;
      if (prev && q.type === prev.type && q.type !== 'absurda') return false;
      if ((packCount.get(q.pack) ?? 0) >= 2) return false;
      if (mixed && (editionCount.get(q.edition) ?? 0) >= 3) return false;
      if (strictDiff && q.difficulty !== wantDiff) return false;
      return true;
    };
    const q =
      candidates.find((c) => ok(c, true)) ??
      candidates.find((c) => ok(c, false)) ??
      candidates.find((c) => !picked.includes(c));
    if (!q) break;
    picked.push(q);
    typeCount[q.type]++;
    packCount.set(q.pack, (packCount.get(q.pack) ?? 0) + 1);
    editionCount.set(q.edition, (editionCount.get(q.edition) ?? 0) + 1);
  }
  return picked;
}

const getSchedule = async (date: string, edition: EditionId) =>
  (await db.one<{ question_ids: string }>('SELECT question_ids FROM daily_schedule WHERE edition = ? AND date = ?', edition, date))
    ?.question_ids;

function addDays(date: string, delta: number): string {
  const d = new Date(date + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/**
 * Preguntas del desafío de una fecha. Si administración la programó, se respeta.
 * Si no, se genera de forma determinista y se GUARDA: así todos los jugadores
 * reciben exactamente lo mismo aunque luego se editen las preguntas.
 */
export async function dailyQuestionIds(date: string, edition: EditionId = 'terror'): Promise<string[]> {
  const row = await getSchedule(date, edition);
  if (row) return JSON.parse(row) as string[];

  const recent = new Set<string>();
  const prev = await db.all<{ question_ids: string }>(
    'SELECT question_ids FROM daily_schedule WHERE edition = ? AND date >= ? AND date < ?',
    edition,
    addDays(date, -12),
    date,
  );
  for (const r of prev) for (const id of JSON.parse(r.question_ids) as string[]) recent.add(id);
  // La semilla de terror no lleva la versión: así sus retos ya generados no cambian.
  const seed = edition === 'terror' ? `hdp-daily-${date}` : `hdp-daily-${edition}-${date}`;
  const ids = pickBalanced(await activeQuestions({ edition }), seed, recent).map((q) => q.id);
  // Si otra instancia la generó a la vez, gana la primera: todos reciben lo mismo.
  await db.run(
    'INSERT INTO daily_schedule (edition, date, question_ids, created_by, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (edition, date) DO NOTHING',
    edition,
    date,
    JSON.stringify(ids),
    'auto',
    Date.now(),
  );
  return JSON.parse((await getSchedule(date, edition))!) as string[];
}

/** Fechas del archivo (pasadas, desde el lanzamiento). Se generan en orden cronológico. */
export async function archiveDates(limit = 60, edition: EditionId = 'terror'): Promise<string[]> {
  const today = todayKey();
  const out: string[] = [];
  let d = addDays(today, -1);
  while (out.length < limit && challengeNumberFor(d) >= 1) {
    out.push(d);
    d = addDays(d, -1);
  }
  // Generar de la más antigua a la más reciente mantiene la regla de «no repetir».
  const have = new Set(
    (await db.all<{ date: string }>('SELECT date FROM daily_schedule WHERE edition = ? AND date >= ?', edition, out.at(-1) ?? today)).map(
      (r) => r.date,
    ),
  );
  for (const date of out.slice().reverse()) if (!have.has(date)) await dailyQuestionIds(date, edition);
  return out;
}

export { addDays };
