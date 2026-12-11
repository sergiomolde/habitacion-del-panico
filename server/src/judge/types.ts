import type { QuestionType, RarityId } from '@hdp/shared';

export type InvalidReason =
  | ''
  | 'vacia'
  | 'incoherente'
  | 'fuera_de_tema'
  | 'incorrecta'
  | 'ofensiva'
  | 'manipulacion'
  | 'no_verificada';

/** Lo que decide un juez (IA o local) antes de aplicar la rareza observada. */
export interface Judgment {
  questionType: QuestionType;
  isValid: boolean;
  invalidReason: InvalidReason;
  canonical: string;
  originality: number;
  rarity: RarityId;
  explanation: string;
  weird: boolean;
}

export interface AiUsage {
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheRead: number;
  cacheWrite: number;
  latencyMs: number;
}

/** Precio por millón de tokens (USD), para estimar el coste en el panel y en el benchmark. */
export const PRICING: Record<string, { input: number; output: number; cacheRead: number; cacheWrite: number }> = {
  'claude-opus-5-5': { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
  'claude-sonnet-5-5': { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  'claude-haiku-5-5': { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
};

export function estimateCostUsd(u: Pick<AiUsage, 'model' | 'inputTokens' | 'outputTokens' | 'cacheRead' | 'cacheWrite'>): number {
  const p = PRICING[u.model] ?? PRICING['claude-opus-5-5']!;
  return (
    (u.inputTokens * p.input + u.outputTokens * p.output + u.cacheRead * p.cacheRead + u.cacheWrite * p.cacheWrite) /
    1_000_000
  );
}
