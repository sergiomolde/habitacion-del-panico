import Anthropic from '@anthropic-ai/sdk';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { z } from 'zod';
import { config } from '../config.js';
import type { QuestionRow } from '../game/questionsRepo.js';
import { JUDGE_JSON_SCHEMA, JUDGE_SYSTEM_PROMPT, judgeUserMessage } from './prompt.js';
import type { AiUsage, Judgment } from './types.js';

const JudgeOutput = z.object({
  question_type: z.enum(['objetiva', 'creativa', 'hipotetica', 'absurda']),
  is_valid: z.boolean(),
  invalid_reason: z.enum(['', 'vacia', 'incoherente', 'fuera_de_tema', 'incorrecta', 'ofensiva', 'manipulacion']),
  canonical_answer: z.string(),
  originality_score: z.number(),
  rarity_category: z.enum(['victima', 'sospechoso', 'superviviente', 'expediente', 'fuera', 'habitante']),
  explanation: z.string(),
  is_weird: z.boolean(),
});

export class JudgeRefusal extends Error {}

/** ¿Hay credenciales de la API de Claude en el servidor? (nunca se exponen al cliente) */
export function hasCredentials(): boolean {
  if (config.judgeDisabled) return false;
  const e = process.env;
  if (e.ANTHROPIC_API_KEY || e.ANTHROPIC_AUTH_TOKEN || e.ANTHROPIC_PROFILE) return true;
  if (e.ANTHROPIC_FEDERATION_RULE_ID && e.ANTHROPIC_ORGANIZATION_ID) return true;
  // Perfil de `ant auth login`
  return fs.existsSync(path.join(os.homedir(), '.config', 'anthropic'));
}

let client: Anthropic | null = null;
function getClient(): Anthropic {
  // En funciones sin servidor no hay margen para reintentos: si falla, actúa el juez local.
  client ??= new Anthropic({ maxRetries: config.serverless ? 0 : 1 });
  return client;
}

export async function callClaudeJudge(
  q: QuestionRow,
  answer: string,
  model = config.judgeModel,
  effort = config.judgeEffort,
): Promise<{ judgment: Judgment; usage: AiUsage }> {
  const started = Date.now();
  const response = await getClient().beta.messages.create(
    {
      model,
      max_tokens: 2048,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: {
        effort,
        format: { type: 'json_schema', schema: JUDGE_JSON_SCHEMA as unknown as Record<string, unknown> },
      },
      system: [{ type: 'text', text: JUDGE_SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: judgeUserMessage(q, answer) }],
    },
    { timeout: config.judgeTimeoutMs },
  );
  const latencyMs = Date.now() - started;

  const usage: AiUsage = {
    model: response.model ?? model,
    inputTokens: response.usage.input_tokens ?? 0,
    outputTokens: response.usage.output_tokens ?? 0,
    cacheRead: response.usage.cache_read_input_tokens ?? 0,
    cacheWrite: response.usage.cache_creation_input_tokens ?? 0,
    latencyMs,
  };

  if (response.stop_reason === 'refusal') {
    throw Object.assign(new JudgeRefusal('El modelo rechazó evaluar la respuesta'), { usage });
  }

  let text = '';
  for (const block of response.content) if (block.type === 'text') text += block.text;
  const parsed = JudgeOutput.parse(JSON.parse(text));

  const isValid = parsed.is_valid && parsed.invalid_reason === '';
  const judgment: Judgment = {
    questionType: parsed.question_type,
    isValid,
    invalidReason: isValid ? '' : parsed.invalid_reason || 'fuera_de_tema',
    canonical: parsed.canonical_answer.trim().toLowerCase().slice(0, 60),
    originality: isValid ? Math.max(0, Math.min(100, Math.round(parsed.originality_score))) : 0,
    rarity: isValid ? parsed.rarity_category : 'victima',
    explanation: parsed.explanation.trim().slice(0, 180),
    weird: parsed.is_weird,
  };
  return { judgment, usage };
}
