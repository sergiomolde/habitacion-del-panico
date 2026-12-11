import {
  RARITY_BY_ID,
  normalizeAnswer,
  rarityByTier,
  todayKey,
  type RarityId,
  type Verdict,
} from '@hdp/shared';
import { bump, db } from '../db.js';
import { allow } from '../security.js';
import { config } from '../config.js';
import type { QuestionRow } from '../game/questionsRepo.js';
import { callClaudeJudge, hasCredentials, JudgeRefusal } from './claude.js';
import { localJudge, precheck } from './local.js';
import type { AiUsage, Judgment } from './types.js';

// ─────────────────────────────────────────────────────────────
// Orquestador del juicio:
//   1. Filtro previo gratuito (vacía, basura, manipulación, insultos).
//   2. Caché (pregunta + respuesta normalizada) → misma respuesta, mismo juicio.
//   3. Deduplicación en vuelo (dos jugadores escriben lo mismo a la vez = 1 llamada).
//   4. IA con límite de concurrencia, cola y presupuesto diario.
//   5. Juez local si la IA no está disponible o falla.
//   6. Ajuste por rareza observada (recuento agregado de respuestas reales).
//   7. Los puntos los decide SIEMPRE el servidor a partir de la categoría.
// ─────────────────────────────────────────────────────────────

interface CachedRow {
  id: number;
  result: string;
  source: string;
  override: number;
}

// ── Limitador de concurrencia ────────────────────────────────
let active = 0;
const waiting: Array<() => void> = [];
async function withSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (active >= config.judgeMaxConcurrent) {
    if (waiting.length >= config.judgeMaxQueue) throw new Error('cola_llena');
    await new Promise<void>((resolve) => waiting.push(resolve));
  }
  active++;
  try {
    return await fn();
  } finally {
    active--;
    waiting.shift()?.();
  }
}

const inFlight = new Map<string, Promise<{ judgment: Judgment; source: 'ia' | 'local'; model: string | null }>>();

export function aiEnabled(): boolean {
  return hasCredentials();
}

async function logUsage(u: AiUsage | null, ok: boolean, error: string | null) {
  await db.run(
    `INSERT INTO ai_calls (ts, day, model, input_tokens, output_tokens, cache_read, cache_write, latency_ms, ok, error)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    Date.now(),
    todayKey(),
    u?.model ?? config.judgeModel,
    u?.inputTokens ?? 0,
    u?.outputTokens ?? 0,
    u?.cacheRead ?? 0,
    u?.cacheWrite ?? 0,
    u?.latencyMs ?? 0,
    ok ? 1 : 0,
    error,
  );
}

/**
 * Reserva atómica de una llamada del presupuesto diario (compartido entre instancias):
 * solo incrementa si queda cupo, así nunca se supera el límite aunque lleguen mil a la vez.
 */
async function reserveAiCall(day: string): Promise<boolean> {
  if (!(await allow('ai-global', config.judgeMaxPerMinute, config.judgeMaxPerMinute))) return false;
  const row = await db.one(
    `INSERT INTO metrics (day, key, value) VALUES (?, 'ai_calls', 1)
     ON CONFLICT (day, key) DO UPDATE SET value = metrics.value + 1 WHERE metrics.value < ?
     RETURNING value`,
    day,
    config.judgeDailyCallLimit,
  );
  return !!row;
}

async function freshJudgment(q: QuestionRow, answer: string) {
  const day = todayKey();
  if (aiEnabled() && (await reserveAiCall(day))) {
    try {
      const { judgment, usage } = await withSlot(() => callClaudeJudge(q, answer));
      await logUsage(usage, true, null);
      return { judgment, source: 'ia' as const, model: usage.model };
    } catch (err) {
      const usage = (err as { usage?: AiUsage }).usage ?? null;
      const msg = err instanceof JudgeRefusal ? 'refusal' : err instanceof Error ? err.message.slice(0, 200) : 'error';
      await logUsage(usage, false, msg);
      await bump(day, 'judge_ai_error');
      if (err instanceof JudgeRefusal) {
        // El modelo no quiso evaluarla: casi siempre es contenido problemático.
        return {
          judgment: {
            ...localJudge(q, answer),
            isValid: false,
            invalidReason: 'ofensiva' as const,
            rarity: 'victima' as RarityId,
            originality: 0,
            explanation: 'El jurado se niega a mirar eso. Y mira que ha visto cosas.',
          },
          source: 'local' as const,
          model: null,
        };
      }
    }
  } else if (aiEnabled()) {
    await bump(day, 'judge_budget_exhausted');
  }
  return { judgment: localJudge(q, answer), source: 'local' as const, model: null };
}

/** Rareza observada: qué parte de los jugadores dio esta misma respuesta canónica. */
export function frequencyTier(share: number): number {
  if (share >= 0.25) return 1;
  if (share >= 0.12) return 2;
  if (share >= 0.05) return 3;
  if (share >= 0.02) return 4;
  if (share >= 0.006) return 5;
  return 6;
}

export function blendTiers(aiTier: number, freqTier: number | null): number {
  if (freqTier === null) return aiTier;
  // La IA pesa más (entiende el ingenio); la frecuencia corrige obviedades y premia rarezas reales.
  // Una respuesta común nunca sube por encima de lo que la IA dio; una rara solo sube un escalón.
  const blended = Math.round(aiTier * 0.6 + freqTier * 0.4);
  return Math.max(1, Math.min(6, Math.min(blended, aiTier + 1)));
}

export interface JudgeOptions {
  /** Si la respuesta debe sumarse al recuento de rareza (no en partidas de práctica repetidas). */
  countForRarity: boolean;
}

export async function judgeAnswer(q: QuestionRow, rawAnswer: string, opts: JudgeOptions): Promise<Verdict> {
  const answer = rawAnswer.trim().slice(0, 80);
  const day = todayKey();
  const pre = precheck(answer);
  if (pre) {
    await bump(day, 'judge_precheck');
    return {
      isValid: false,
      answerType: q.type,
      canonical: normalizeAnswer(answer),
      rarity: 'victima',
      points: 0,
      originality: 0,
      explanation: pre.explanation,
      flags: [pre.reason],
      source: 'local',
    };
  }

  const norm = normalizeAnswer(answer) || answer.toLowerCase();
  let judgment: Judgment;
  let source: Verdict['source'];
  let evaluationId: number | undefined;
  let override = false;

  // Lectura + contador de uso en una sola sentencia.
  const cached = await db.one<CachedRow>(
    `UPDATE evaluations SET hits = hits + 1, updated_at = ? WHERE question_id = ? AND norm_answer = ?
     RETURNING id, result, source, override`,
    Date.now(),
    q.id,
    norm,
  );
  if (cached) {
    judgment = JSON.parse(cached.result) as Judgment;
    source = 'cache';
    evaluationId = cached.id;
    override = cached.override === 1;
    await bump(day, 'judge_cache');
  } else {
    const key = `${q.id}::${norm}`;
    let p = inFlight.get(key);
    if (!p) {
      p = freshJudgment(q, answer).finally(() => inFlight.delete(key));
      inFlight.set(key, p);
    }
    const fresh = await p;
    judgment = fresh.judgment;
    source = fresh.source;
    await bump(day, source === 'ia' ? 'judge_ai' : 'judge_local');
    // Solo se cachean los juicios de la IA: los locales se recalcularán cuando haya IA.
    if (source === 'ia') {
      const now = Date.now();
      const flagged = !judgment.isValid || judgment.weird || judgment.rarity === 'habitante' ? 1 : 0;
      const row = await db.one<{ id: number }>(
        `INSERT INTO evaluations (question_id, norm_answer, sample_answer, result, source, model, flagged, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (question_id, norm_answer) DO UPDATE SET hits = evaluations.hits + 1, updated_at = excluded.updated_at
         RETURNING id`,
        q.id,
        norm,
        answer,
        JSON.stringify(judgment),
        'ia',
        fresh.model,
        flagged,
        now,
        now,
      );
      evaluationId = row?.id;
    }
  }

  // ── Rareza observada ──
  let tier = RARITY_BY_ID[judgment.rarity].tier;
  let sameAnswers: number | undefined;
  let totalAnswers: number | undefined;
  if (judgment.isValid) {
    const canonical = (judgment.canonical || norm).slice(0, 60);
    let n: number;
    if (opts.countForRarity) {
      n = (await db.one<{ n: number }>(
        `INSERT INTO answer_counts (question_id, canonical, n) VALUES (?, ?, 1)
         ON CONFLICT (question_id, canonical) DO UPDATE SET n = answer_counts.n + 1 RETURNING n`,
        q.id,
        canonical,
      ))!.n;
    } else {
      n = ((await db.one<{ n: number }>('SELECT n FROM answer_counts WHERE question_id = ? AND canonical = ?', q.id, canonical))?.n ?? 0) + 1;
    }
    const total =
      (await db.one<{ t: number }>('SELECT COALESCE(SUM(n), 0) AS t FROM answer_counts WHERE question_id = ?', q.id))!.t +
      (opts.countForRarity ? 0 : 1);
    sameAnswers = n - 1;
    totalAnswers = total;
    if (!override && total >= config.raritySampleMin) {
      tier = blendTiers(tier, frequencyTier(n / total));
    }
  }

  const rarity = judgment.isValid ? rarityByTier(tier) : RARITY_BY_ID.victima;
  const flags: string[] = [];
  if (!judgment.isValid && judgment.invalidReason) flags.push(judgment.invalidReason);
  if (judgment.weird) flags.push('rara');

  return {
    isValid: judgment.isValid,
    answerType: judgment.questionType,
    canonical: judgment.canonical || norm,
    rarity: rarity.id,
    points: judgment.isValid ? rarity.points : 0,
    originality: judgment.originality,
    explanation: judgment.explanation,
    flags,
    source,
    sameAnswers,
    totalAnswers,
    evaluationId,
  };
}

/** Limpieza periódica de la caché: se conservan las correcciones manuales y lo muy usado. */
export async function purgeEvaluationCache() {
  const now = Date.now();
  const n = await db.run('DELETE FROM evaluations WHERE override = 0 AND updated_at < ? AND hits < 5', now - config.cacheTtlDays * 86_400_000);
  await db.run('DELETE FROM ai_calls WHERE ts < ?', now - 180 * 86_400_000);
  await db.run('DELETE FROM rate_limits WHERE updated < ?', now - 3600_000);
  // Habitaciones multijugador abandonadas
  await db.run('DELETE FROM mp_rooms WHERE updated_at < ?', now - 6 * 3600_000);
  return n;
}
