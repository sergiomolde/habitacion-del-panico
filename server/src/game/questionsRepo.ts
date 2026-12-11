import { asEdition, type EditionId, type QuestionPublic, type QuestionType } from '@hdp/shared';
import { db } from '../db.js';

export interface QuestionRow {
  id: string;
  text: string;
  type: QuestionType;
  pack: string;
  difficulty: 1 | 2 | 3;
  notes: string;
  obvious: string[];
  accepted: string[];
  active: boolean;
  /** Versión del juego, la de su pack. */
  edition: EditionId;
}

interface RawRow {
  id: string;
  text: string;
  type: string;
  pack: string;
  difficulty: number;
  notes: string;
  obvious: string;
  accepted: string;
  active: number;
  edition: string | null;
}

function hydrate(r: RawRow): QuestionRow {
  return {
    id: r.id,
    text: r.text,
    type: r.type as QuestionType,
    pack: r.pack,
    difficulty: Math.max(1, Math.min(3, r.difficulty)) as 1 | 2 | 3,
    notes: r.notes,
    obvious: JSON.parse(r.obvious) as string[],
    accepted: JSON.parse(r.accepted) as string[],
    active: r.active === 1,
    edition: asEdition(r.edition),
  };
}

// Caché en memoria por instancia (las preguntas cambian poco). Administración la invalida al editar;
// otras instancias la refrescan como mucho en CACHE_MS.
const CACHE_MS = 30_000;
let cache: { at: number; all: QuestionRow[]; byId: Map<string, QuestionRow> } | null = null;

async function load() {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache;
  const all = (await db.all<RawRow>('SELECT q.*, p.edition FROM questions q LEFT JOIN packs p ON p.id = q.pack ORDER BY q.id')).map(hydrate);
  cache = { at: Date.now(), all, byId: new Map(all.map((q) => [q.id, q])) };
  return cache;
}

export function invalidateQuestions() {
  cache = null;
}

export async function getQuestion(id: string): Promise<QuestionRow | null> {
  return (await load()).byId.get(id) ?? null;
}

export async function getQuestions(ids: string[]): Promise<QuestionRow[]> {
  const c = await load();
  return ids.map((id) => c.byId.get(id)).filter((q): q is QuestionRow => !!q);
}

/** Preguntas activas, de un pack o de una versión («global» = todas). */
export async function activeQuestions(opts: { pack?: string; edition?: EditionId } = {}): Promise<QuestionRow[]> {
  const { pack, edition } = opts;
  return (await load()).all.filter(
    (q) => q.active && (!pack || q.pack === pack) && (!edition || edition === 'global' || q.edition === edition),
  );
}

export async function allQuestions(): Promise<QuestionRow[]> {
  return (await load()).all;
}

export function toPublic(q: QuestionRow): QuestionPublic {
  return { id: q.id, text: q.text, type: q.type, pack: q.pack, difficulty: q.difficulty };
}
