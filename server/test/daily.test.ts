import { describe, expect, it } from 'vitest';
import { activeQuestions } from '../src/game/questionsRepo.js';
import { dailyQuestionIds, pickBalanced } from '../src/game/daily.js';

describe('selección equilibrada del desafío diario', () => {
  it('cumple las reglas de variedad en 200 semillas distintas', async () => {
    const pool = await activeQuestions();
    expect(pool.length).toBeGreaterThanOrEqual(100);
    for (let s = 0; s < 200; s++) {
      const qs = pickBalanced(pool, `seed-${s}`, new Set());
      expect(qs).toHaveLength(7);
      expect(new Set(qs.map((q) => q.id)).size).toBe(7);
      expect(qs.filter((q) => q.type === 'objetiva').length).toBeLessThanOrEqual(3);
      for (let i = 1; i < qs.length; i++) {
        const [a, b] = [qs[i - 1]!, qs[i]!];
        expect(a.type === 'objetiva' && b.type === 'objetiva').toBe(false);
        if (a.type !== 'absurda') expect(a.type === b.type).toBe(false);
      }
      const perPack = new Map<string, number>();
      for (const q of qs) perPack.set(q.pack, (perPack.get(q.pack) ?? 0) + 1);
      expect(Math.max(...perPack.values())).toBeLessThanOrEqual(2);
    }
  });
  it('es igual para todo el mundo (determinista y persistido)', async () => {
    expect(await dailyQuestionIds('2026-12-24')).toEqual(await dailyQuestionIds('2026-12-24'));
    expect(await dailyQuestionIds('2026-12-24')).not.toEqual(await dailyQuestionIds('2026-12-25'));
  });
});

describe('versiones del juego', () => {
  it('cada versión tiene su propio desafío, con preguntas solo de esa versión; la global las mezcla', async () => {
    const pool = await activeQuestions();
    const edOf = new Map(pool.map((q) => [q.id, q.edition]));
    const date = '2026-12-30';
    for (const ed of ['terror', 'clasica', 'dibujos'] as const) {
      const ids = await dailyQuestionIds(date, ed);
      expect(ids).toHaveLength(7);
      expect(ids.every((id) => edOf.get(id) === ed)).toBe(true);
    }
    for (let d = 1; d <= 20; d++) {
      const ids = await dailyQuestionIds(`2027-01-${String(d).padStart(2, '0')}`, 'global');
      const count = new Map<string, number>();
      for (const id of ids) count.set(edOf.get(id)!, (count.get(edOf.get(id)!) ?? 0) + 1);
      expect(Math.max(...count.values())).toBeLessThanOrEqual(3);
      expect(count.size).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('niveles por versión', () => {
  it('cada versión recorre sus 7 escenarios y la global mezcla las tres', async () => {
    const { phaseForQuestion } = await import('@hdp/shared');
    for (const ed of ['terror', 'clasica', 'dibujos'] as const) {
      const ps = Array.from({ length: 7 }, (_, i) => phaseForQuestion(i, 7, ed));
      expect(ps.map((p) => p.index)).toEqual([1, 2, 3, 4, 5, 6, 7]);
      expect(ps.every((p) => p.set === ed && p.scene === p.index)).toBe(true);
    }
    const g = Array.from({ length: 7 }, (_, i) => phaseForQuestion(i, 7, 'global'));
    expect(g.map((p) => p.index)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(new Set(g.map((p) => p.set)).size).toBe(3);
    // Noche sin fin: tres preguntas por estancia y luego se queda en la última
    expect(phaseForQuestion(6, 999, 'dibujos').id).toBe('mar');
    expect(phaseForQuestion(40, 999, 'clasica').id).toBe('final');
  });
});
