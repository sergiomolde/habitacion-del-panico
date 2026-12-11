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
