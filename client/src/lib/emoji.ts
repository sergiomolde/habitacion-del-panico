import type { RunAnswerSummary } from '@hdp/shared';

const EMOJI: Record<string, string> = {
  habitante: '🟥',
  fuera: '🟪',
  expediente: '🟦',
  superviviente: '🟨',
  sospechoso: '🟫',
  victima: '⬛',
};

export function emojiRow(answers: RunAnswerSummary[]): string {
  return answers.map((a) => (a.verdict.isValid ? EMOJI[a.verdict.rarity] : '✖️')).join('');
}

