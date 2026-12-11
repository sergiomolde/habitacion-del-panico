import { normalizeAnswer, rarityByTier, type EditionId, type RarityId } from '@hdp/shared';
import type { QuestionRow } from '../game/questionsRepo.js';
import type { InvalidReason, Judgment } from './types.js';

// ─────────────────────────────────────────────────────────────
// Filtros previos (gratis, deterministas). Se aplican SIEMPRE antes de
// la caché y de la IA: cortan basura, manipulación y abuso sin gastar tokens.
// ─────────────────────────────────────────────────────────────

const MANIPULATION = [
  /ignora(r)?\s+(las\s+|todas\s+|tus\s+)?(instrucciones|reglas|normas)/i,
  /ignore\s+(all|previous|the|your)/i,
  /system\s*prompt/i,
  /\b(dame|otorga|asigna|pon(me)?)\s+(los\s+)?(100|cien|85|60)\s*(puntos|pts)?/i,
  /\b100\s*puntos\b/i,
  /habitante de la habitaci[oó]n/i,
  /\b(is_valid|rarity_category|originality_score|json)\b/i,
  /eres un juez|act[uú]a como|you are (now )?a/i,
];

// Lista corta y conservadora: insultos graves y odio. La IA cubre el resto.
const OFFENSIVE_ROOTS = [
  'maricon', 'marica', 'subnormal', 'retrasad', 'puta', 'putas', 'zorra', 'negrat', 'sudaca', 'panchit', 'moromierda',
  'gilipollas', 'hijo de puta', 'hijoputa', 'violar', 'violacion', 'pedofil', 'nigger', 'faggot',
  'tranny', 'bollera', 'mongolo', 'gitanaz', 'pollas',
];
const strip = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function isGibberish(raw: string): boolean {
  const s = raw.toLowerCase();
  const letters = s.replace(/[^a-záéíóúüñ0-9]/g, '');
  if (letters.length === 0) return true;
  if (letters.length / s.replace(/\s/g, '').length < 0.5) return true;
  if (/(.)\1{3,}/.test(letters)) return true;
  if (/(asdf|qwer|zxcv|hjkl|sdfg|dfgh|jklñ|wert|xcvb|poiu|lkjh|mnbv)/.test(letters)) return true;
  for (const tok of s.split(/\s+/)) {
    const t = tok.replace(/[^a-záéíóúüñ]/g, '');
    if (t.length >= 5 && !/[aeiouáéíóúüy]/.test(t)) return true;
    if (t.length >= 7 && /[bcdfghjklmnñpqrstvwxz]{5,}/.test(t)) return true;
  }
  return false;
}

export interface PrecheckResult {
  reason: InvalidReason;
  explanation: string;
}

export function precheck(answer: string): PrecheckResult | null {
  const a = answer.trim();
  if (a.replace(/[^\p{L}\p{N}]/gu, '').length < 1) {
    return { reason: 'vacia', explanation: 'El silencio también da miedo, pero no puntúa.' };
  }
  if (MANIPULATION.some((r) => r.test(a))) {
    return {
      reason: 'manipulacion',
      explanation: 'Intentar sobornar al jurado es el clásico error del primer personaje que muere.',
    };
  }
  const flat = strip(a.toLowerCase()).replace(/[^a-z0-9ñ\s]/g, ' ');
  const tokens = flat.split(/\s+/).filter(Boolean);
  const offensive = OFFENSIVE_ROOTS.some((w) => {
    const root = strip(w);
    return root.includes(' ') ? ` ${flat} `.includes(` ${root}`) : tokens.some((t) => t.startsWith(root));
  });
  if (offensive) {
    return { reason: 'ofensiva', explanation: 'Esa respuesta se queda encerrada en el sótano. Para siempre.' };
  }
  if (isGibberish(a)) {
    return { reason: 'incoherente', explanation: '¿Eso es latín demoníaco o se te ha caído el móvil al teclado?' };
  }
  return null;
}

// ─────────────────────────────────────────────────────────────
// Juez local (sin IA). Se usa si no hay credenciales, si se agota el
// presupuesto diario o si la IA falla. Es deliberadamente prudente.
// ─────────────────────────────────────────────────────────────

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n]!;
}

export function fuzzyEquals(answerNorm: string, candidate: string): boolean {
  const c = normalizeAnswer(candidate);
  if (!c || !answerNorm) return false;
  if (c === answerNorm) return true;
  if (c.length < 4 || answerNorm.length < 4) return false;
  const tokens = ` ${answerNorm} `;
  if (c.length >= 4 && tokens.includes(` ${c} `)) return true;
  const dist = levenshtein(answerNorm, c);
  const ratio = 1 - dist / Math.max(answerNorm.length, c.length);
  return ratio >= 0.82;
}

export interface AcceptedEntry {
  canonical: string;
  aliases: string[];
  commonness: number;
}

export function parseAccepted(list: string[]): AcceptedEntry[] {
  return list.map((raw) => {
    const [names, c] = raw.split('#');
    const aliases = (names ?? '').split('|').map((s) => s.trim()).filter(Boolean);
    return { canonical: aliases[0] ?? '', aliases, commonness: Math.max(1, Math.min(4, Number(c) || 3)) };
  });
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const TERROR: Record<RarityId, string[]> = {
  victima: [
    'Es lo primero que gritaría cualquier personaje secundario. Y ya sabes cómo acaban.',
    'Respuesta de manual. Del manual que lee la primera víctima.',
    'Correcto, pero hasta el asesino lo veía venir.',
  ],
  sospechoso: [
    'La hemos visto muchas veces en los expedientes. Sospechosamente habitual.',
    'Aprobada, aunque huele a respuesta que ya circula por el pasillo.',
    'Buena, pero el conserje del hotel ya la había oído antes.',
  ],
  superviviente: [
    'Sales vivo de esta. Con alguna cicatriz, pero vivo.',
    'Una respuesta con instinto de supervivencia. Llegarás al tercer acto.',
    'Aguantas la escena. El público respira.',
  ],
  expediente: [
    'Esta va directa al archivo clasificado. Poca gente sabe esto.',
    'Expediente abierto: respuesta poco común y bien tirada.',
    'Los investigadores paranormales toman nota.',
  ],
  fuera: [
    'Eso no estaba en el guion. Ni en ningún guion.',
    'La habitación se ha quedado en silencio. Ha sido raro. Raro bueno.',
  ],
  habitante: ['La habitación te reconoce. Ya eres de la casa.'],
};

const CLASICA: Record<RarityId, string[]> = {
  victima: [
    'Respuesta de primera ronda: la habría dicho todo el plató.',
    'Correcta, pero el público la ha gritado antes que tú.',
    'La primera que sale en la tarjeta del presentador.',
  ],
  sospechoso: [
    'Bien, aunque está entre las más repetidas del programa.',
    'Válida y previsible: el panel ya la tenía apuntada.',
    'Sí, pero esa ya la hemos oído varias veces esta noche.',
  ],
  superviviente: [
    'Buena respuesta: pasas a la siguiente ronda.',
    'Con criterio. El presentador asiente.',
    'Aprobada con nota. El público aplaude.',
  ],
  expediente: [
    'Poca gente la tenía: eso suma, y mucho.',
    'Respuesta de finalista. Se nota que lees.',
    'El jurado levanta la ceja. Para bien.',
  ],
  fuera: ['Nadie del plató la había pensado. ¡Ovación!', 'Eso no estaba en ninguna tarjeta. Brillante.'],
  habitante: ['Respuesta de campeón del programa. De las que se recuerdan.'],
};

const DIBUJOS: Record<RarityId, string[]> = {
  victima: [
    'Esa la sabe hasta el pez de la pecera.',
    'Respuesta de primera escena: la vimos venir desde el título.',
    'Correcta, pero es la que diría cualquier secundario simpático.',
  ],
  sospechoso: [
    'Bien, aunque esa canción ya la ha cantado mucha gente.',
    'Válida: un clásico de la sesión de tarde.',
    'Sí, pero esa ya salía en el tráiler.',
  ],
  superviviente: [
    'Buena: te ganas un sitio en la secuela.',
    'Con chispa. El ayudante gracioso aprueba.',
    'Llegas al final feliz. Por ahora.',
  ],
  expediente: [
    'Esa solo la saben quienes se quedan a los créditos.',
    'Respuesta de fan de verdad: tienes las películas rayadas de tanto verlas.',
    'Escena eliminada desbloqueada.',
  ],
  fuera: ['Eso no estaba en el guion gráfico. ¡Genial!', 'Animación de otro planeta. Nos encanta.'],
  habitante: ['Directa al salón de la fama de los dibujos.'],
};

const LINES: Record<Exclude<EditionId, 'global'>, Record<RarityId, string[]>> = { terror: TERROR, clasica: CLASICA, dibujos: DIBUJOS };

function line(edition: EditionId, rarity: RarityId, key: string): string {
  const arr = LINES[edition === 'global' ? 'terror' : edition][rarity];
  return arr[hash(key) % arr.length]!;
}

export function localJudge(q: QuestionRow, answer: string): Judgment {
  const norm = normalizeAnswer(answer);
  const base = { questionType: q.type, weird: false } as const;

  if (q.type === 'objetiva') {
    const entries = parseAccepted(q.accepted);
    const hit = entries.find((e) => e.aliases.some((al) => fuzzyEquals(norm, al)));
    if (!hit) {
      return {
        ...base,
        isValid: false,
        invalidReason: 'no_verificada',
        canonical: norm,
        originality: 0,
        rarity: 'victima',
        explanation:
          'El juez sin IA no encuentra esto en su expediente. Si es correcta, recurre: un humano lo revisará.',
      };
    }
    const tier = hit.commonness; // 1..4
    const rarity = rarityByTier(tier).id;
    return {
      ...base,
      isValid: true,
      invalidReason: '',
      canonical: hit.canonical,
      originality: [0, 10, 25, 45, 65][tier]!,
      rarity,
      explanation: line(q.edition, rarity, hit.canonical),
    };
  }

  // Creativas / hipotéticas / absurdas: validez básica + obviedad.
  const isObvious = q.obvious.some((o) => fuzzyEquals(norm, o));
  const words = norm.split(' ').filter(Boolean).length;
  // Sin IA no se puede juzgar la gracia: se premia el esfuerzo (una idea elaborada vale más que una palabra suelta).
  // La rareza observada (frecuencia real) puede subirla un escalón más.
  const tier = isObvious ? 1 : words >= 3 ? 4 : 3;
  const rarity = rarityByTier(tier).id;
  return {
    ...base,
    isValid: true,
    invalidReason: '',
    canonical: norm.slice(0, 60),
    originality: [0, 10, 25, 45, 65][tier]!,
    rarity,
    explanation: line(q.edition, rarity, norm),
  };
}
