// ─────────────────────────────────────────────────────────────
// HABITACIÓN DEL PÁNICO · Dominio compartido cliente/servidor
// ─────────────────────────────────────────────────────────────

export const QUESTIONS_PER_RUN = 7;
export const SECONDS_PER_QUESTION = 25;
/** Margen de red aceptado por el servidor (ms) sobre los 25 s. */
export const NETWORK_GRACE_MS = 2500;
export const MAX_ANSWER_LENGTH = 80;
export const ENDLESS_LIVES = 3;
/** Día 1 del desafío diario (para numerar «DESAFÍO DIARIO #N»). */
export const LAUNCH_DATE = '2026-08-04';

// ── Tipos de pregunta ────────────────────────────────────────
export type QuestionType = 'objetiva' | 'creativa' | 'hipotetica' | 'absurda';

export const QUESTION_TYPE_LABEL: Record<QuestionType, string> = {
  objetiva: 'Conocimiento',
  creativa: 'Creatividad',
  hipotetica: 'Hipótesis',
  absurda: 'Humor absurdo',
};

// ── Versiones del juego ──────────────────────────────────────
/** Cada versión es un juego completo: su reto diario, su clasificación, sus packs. «global» mezcla las demás. */
export type EditionId = 'terror' | 'clasica' | 'dibujos' | 'global';

export interface EditionInfo {
  id: EditionId;
  name: string;
  tagline: string;
  icon: string;
}

export const EDITIONS: EditionInfo[] = [
  { id: 'terror', name: 'Terror', tagline: 'Cine de miedo, culto y humor negro.', icon: '🔪' },
  { id: 'clasica', name: 'Clásica', tagline: 'Cultura general de toda la vida.', icon: '🎓' },
  { id: 'dibujos', name: 'Dibujos animados', tagline: 'Películas y series de animación.', icon: '🎨' },
  { id: 'global', name: 'Global', tagline: 'Un poco de todo: preguntas de todas las versiones.', icon: '🌍' },
];
export const EDITION_IDS = EDITIONS.map((e) => e.id);
export const EDITION_BY_ID = Object.fromEntries(EDITIONS.map((e) => [e.id, e])) as Record<EditionId, EditionInfo>;
export const isEdition = (v: unknown): v is EditionId => EDITION_IDS.includes(v as EditionId);
/** Valor seguro a partir de una entrada no confiable (por defecto, terror). */
export const asEdition = (v: unknown): EditionId => (isEdition(v) ? v : 'terror');

export interface PackInfo {
  id: string;
  name: string;
  description: string;
  icon: string;
  edition: EditionId;
}

export interface QuestionPublic {
  id: string;
  text: string;
  type: QuestionType;
  pack: string;
  difficulty: 1 | 2 | 3;
}

// ── Categorías de rareza ─────────────────────────────────────
export type RarityId =
  | 'victima'
  | 'sospechoso'
  | 'superviviente'
  | 'expediente'
  | 'fuera'
  | 'habitante';

export interface RarityTier {
  id: RarityId;
  name: string;
  points: number;
  tier: number; // 1..6
  color: string;
}

export const RARITY_TIERS: RarityTier[] = [
  { id: 'victima', name: 'Víctima fácil', points: 10, tier: 1, color: '#8a8580' },
  { id: 'sospechoso', name: 'Sospechoso habitual', points: 20, tier: 2, color: '#b8ad9e' },
  { id: 'superviviente', name: 'Superviviente', points: 40, tier: 3, color: '#d9c9a3' },
  { id: 'expediente', name: 'Expediente secreto', points: 60, tier: 4, color: '#7fa7a0' },
  { id: 'fuera', name: 'Fuera de la realidad', points: 85, tier: 5, color: '#a58bd1' },
  { id: 'habitante', name: 'Habitante de la habitación', points: 100, tier: 6, color: '#c8312f' },
];

export const RARITY_BY_ID: Record<RarityId, RarityTier> = Object.fromEntries(
  RARITY_TIERS.map((t) => [t.id, t]),
) as Record<RarityId, RarityTier>;

export function rarityByTier(tier: number): RarityTier {
  const t = Math.max(1, Math.min(6, Math.round(tier)));
  return RARITY_TIERS[t - 1]!;
}

// ── Rangos ───────────────────────────────────────────────────
export interface Rank {
  id: string;
  name: string;
  min: number;
  max: number;
  tagline: string;
  color: string;
  glyph: string; // nombre del emblema SVG en el cliente
}

export const RANKS: Rank[] = [
  { id: 'r0', name: 'Primera víctima', min: 0, max: 99, tagline: 'Muriste antes de los créditos iniciales.', color: '#7c7670', glyph: 'tombstone' },
  { id: 'r1', name: 'Superviviente ocasional', min: 100, max: 199, tagline: 'Saliste vivo. Por los pelos.', color: '#a89f92', glyph: 'candle' },
  { id: 'r2', name: 'Investigador paranormal', min: 200, max: 299, tagline: 'Tu grabadora capta psicofonías.', color: '#c9b98f', glyph: 'recorder' },
  { id: 'r3', name: 'Cazafantasmas', min: 300, max: 399, tagline: 'Los espíritus empiezan a respetarte.', color: '#8fb3a9', glyph: 'trap' },
  { id: 'r4', name: 'Experto en terror', min: 400, max: 499, tagline: 'Gritas a los protagonistas desde el sofá con razón.', color: '#86a0c9', glyph: 'eye' },
  { id: 'r5', name: 'Habitante del más allá', min: 500, max: 599, tagline: 'Ya no está claro de qué lado de la pantalla estás.', color: '#a58bd1', glyph: 'ghost' },
  { id: 'r6', name: 'Maestro del pánico', min: 600, max: 699, tagline: 'Las pesadillas te piden permiso.', color: '#d06a4c', glyph: 'mask' },
  { id: 'r7', name: 'Dueño de la habitación', min: 700, max: 700, tagline: 'La habitación ahora te pertenece. O tú a ella.', color: '#c8312f', glyph: 'key' },
];

export function rankFor(score: number): Rank {
  const s = Math.max(0, Math.min(700, score));
  return RANKS.find((r) => s >= r.min && s <= r.max) ?? RANKS[0]!;
}

// ── Fases / estancias ────────────────────────────────────────
/** Juego de escenarios: cada versión tiene los suyos; la global los mezcla. */
export type SceneSet = 'terror' | 'clasica' | 'dibujos';

export interface Phase {
  index: number; // 1..7: nivel dentro de la partida
  id: string;
  name: string;
  subtitle: string;
  /** Escenario que se dibuja y suena: juego de escenarios y estancia (1..7) dentro de él. */
  set: SceneSet;
  scene: number;
}

type PhaseText = Pick<Phase, 'id' | 'name' | 'subtitle'>;
const level = (set: SceneSet, list: PhaseText[]): Phase[] => list.map((p, i) => ({ ...p, index: i + 1, set, scene: i + 1 }));

const TERROR_PHASES = level('terror', [
  { id: 'habitacion', name: 'La habitación', subtitle: 'Todo parece normal. Demasiado normal.' },
  { id: 'hotel', name: 'El hotel', subtitle: 'Planta tercera. Nadie ha pedido servicio de habitaciones.' },
  { id: 'sotano', name: 'El sótano', subtitle: 'La bombilla solo aguanta un rato más.' },
  { id: 'interrogatorio', name: 'La sala de interrogatorios', subtitle: 'Alguien te observa tras el espejo.' },
  { id: 'casa', name: 'La casa maldita', subtitle: 'La mecedora se mueve sola.' },
  { id: 'pesadilla', name: 'La pesadilla', subtitle: 'No te duermas. Sobre todo, no te duermas.' },
  { id: 'panico', name: 'La habitación del pánico', subtitle: 'El corazón de todo. La puerta se ha cerrado.' },
]);

const CLASICA_PHASES = level('clasica', [
  { id: 'plato', name: 'El plató', subtitle: 'Luces, cámara y primera pregunta.' },
  { id: 'biblioteca', name: 'La biblioteca', subtitle: 'Silencio: aquí se piensa.' },
  { id: 'laboratorio', name: 'El laboratorio', subtitle: 'Algo burbujea en el matraz.' },
  { id: 'estadio', name: 'El estadio', subtitle: 'La grada contiene la respiración.' },
  { id: 'museo', name: 'El museo', subtitle: 'Siglos de historia te miran desde las vitrinas.' },
  { id: 'observatorio', name: 'El observatorio', subtitle: 'Mapas antiguos y un telescopio apuntando al cielo.' },
  { id: 'final', name: 'La gran final', subtitle: 'Todos los focos encima. Esto es por el bote.' },
]);

const DIBUJOS_PHASES = level('dibujos', [
  { id: 'cuarto', name: 'El cuarto de juegos', subtitle: 'Cuando nadie mira, los juguetes cuchichean.' },
  { id: 'bosque', name: 'El bosque encantado', subtitle: 'Las setas brillan y los árboles tienen ojos (simpáticos).' },
  { id: 'mar', name: 'El fondo del mar', subtitle: 'Burbujas, peces curiosos y un tesoro medio enterrado.' },
  { id: 'castillo', name: 'El castillo', subtitle: 'En la torre más alta duerme un dragón. No lo despiertes.' },
  { id: 'espacio', name: 'Rumbo a las estrellas', subtitle: 'Cinco, cuatro, tres, dos, uno… ¡despegue!' },
  { id: 'guarida', name: 'La guarida del villano', subtitle: 'Palancas, botones rojos y un sillón que gira solo.' },
  { id: 'estudio', name: 'El estudio de animación', subtitle: 'Aquí nacen los dibujos. Falta el último fotograma: el tuyo.' },
]);

/** Global: un recorrido por los escenarios de las tres versiones. */
const GLOBAL_PHASES: Phase[] = [
  CLASICA_PHASES[0]!, DIBUJOS_PHASES[1]!, TERROR_PHASES[1]!, CLASICA_PHASES[2]!, DIBUJOS_PHASES[5]!, TERROR_PHASES[5]!, TERROR_PHASES[6]!,
].map((p, i) => ({ ...p, index: i + 1 }));

export const PHASES_BY_EDITION: Record<EditionId, Phase[]> = {
  terror: TERROR_PHASES,
  clasica: CLASICA_PHASES,
  dibujos: DIBUJOS_PHASES,
  global: GLOBAL_PHASES,
};
/** Las de terror (compatibilidad). */
export const PHASES = TERROR_PHASES;

export function phaseForQuestion(index0: number, total = QUESTIONS_PER_RUN, edition: EditionId = 'terror'): Phase {
  const phases = PHASES_BY_EDITION[edition];
  if (total === QUESTIONS_PER_RUN) return phases[Math.min(6, index0)]!;
  // Noche sin fin: tres preguntas por estancia, luego se queda en la última
  return phases[Math.min(6, Math.floor(index0 / 3))]!;
}

// ── Personajes ───────────────────────────────────────────────
export type CharacterId = 'roberto' | 'natalia' | 'sergio' | 'nybu' | 'eric';
export const CHARACTER_IDS: CharacterId[] = ['roberto', 'natalia', 'sergio', 'nybu', 'eric'];

// ── Aspectos (skins) ─────────────────────────────────────────
/** Aspecto por defecto de cada personaje. */
export const DEFAULT_SKIN = 'clasico';

export interface SkinInfo {
  id: string;
  character: CharacterId;
  name: string;
  description: string;
  /** Versión del juego a la que rinde homenaje (colección de cada modo). */
  edition?: EditionId;
}

export const SKINS: SkinInfo[] = [
  { id: 'clasico', character: 'roberto', name: 'Clásico', description: 'Uniforme de policía, placa y emisora. El tipo duro de siempre.' },
  { id: 'gamer', character: 'roberto', name: 'Gamer', description: 'Auriculares con luces, sudadera RGB y ojeras de «una partida más».' },
  { id: 'futbolista', character: 'roberto', name: 'Futbolista terrorífico', description: 'Dorsal 13, camiseta hecha jirones y un balón que te mira.' },
  { id: 'zombi', character: 'roberto', edition: 'terror', name: 'Agente zombi', description: 'Sigue haciendo la ronda… desde 1987. La placa aún brilla; él, no tanto.' },
  { id: 'presentador', character: 'roberto', edition: 'clasica', name: 'Presentador de concurso', description: 'Esmoquin, pajarita y la pregunta de siempre: «¿es su respuesta definitiva?».' },
  { id: 'superagente', character: 'roberto', edition: 'dibujos', name: 'Superagente', description: 'De día patrulla; de noche también, pero con capa. Su superpoder: saber la respuesta antes que tú.' },
  { id: 'polar', character: 'roberto', edition: 'global', name: 'Explorador polar', description: 'Del Polo Norte al Polo Sur sin quitarse la parka. Lleva escarcha hasta en la barba.' },

  { id: 'clasico', character: 'natalia', name: 'Clásica', description: 'Rizos, camiseta gamer y la consola siempre en la mano.' },
  { id: 'nebelung', character: 'natalia', name: 'Gata Nebelung', description: 'Disfraz de gata Nebelung: pelaje gris azulado, larguísimo y sedoso.' },
  { id: 'vigilante', character: 'natalia', name: 'Vigilante terrorífica', description: 'Turno de noche en el edificio vacío. La linterna parpadea.' },
  { id: 'maldita', character: 'natalia', edition: 'terror', name: 'Partida maldita', description: 'Encontró un cartucho sin nombre en un mercadillo. Ahora el juego la juega a ella.' },
  { id: 'arqueologa', character: 'natalia', edition: 'clasica', name: 'Arqueóloga', description: 'Salacot, lupa y mapa del tesoro. Si es antiguo, lo sabe; si no lo sabe, lo excava.' },
  { id: 'pirata', character: 'natalia', edition: 'dibujos', name: 'Capitana pirata', description: 'Capitana del galeón «Pantalla de Carga». Su loro repite las respuestas… a veces bien.' },
  { id: 'aviadora', character: 'natalia', edition: 'global', name: 'Aviadora', description: 'Vuelta al mundo en biplano con una bufanda que nunca deja de ondear.' },

  { id: 'clasico', character: 'sergio', name: 'Clásico', description: 'Gafas, sudadera y código. El informático del grupo.' },
  { id: 'podenco', character: 'sergio', name: 'Perro podenco × chihuahua', description: 'Disfraz de cruce de podenco y chihuahua: orejas enormes, temblor incluido.' },
  { id: 'gnomo', character: 'sergio', name: 'Gnomo terrorífico', description: 'Gorro rojo, barba manchada y un hacha diminuta. No le des la espalda.' },
  { id: 'vampiro', character: 'sergio', edition: 'terror', name: 'Vampiro del wifi', description: 'Solo sale de noche y se alimenta de tu ancho de banda. Cuatro rayitas le devuelven la vida.' },
  { id: 'filosofo', character: 'sergio', edition: 'clasica', name: 'Filósofo griego', description: 'Toga, laurel y gafas. Solo sabe que no sabe nada… salvo programar.' },
  { id: 'robot', character: 'sergio', edition: 'dibujos', name: 'Robot ayudante', description: 'Modelo SRG-0 con gafas de serie. Calcula mil respuestas por segundo y pita cuando duda.' },
  { id: 'buzo', character: 'sergio', edition: 'global', name: 'Buzo de escafandra', description: 'Explora el fondo de todos los océanos con casco de latón… y las gafas puestas por dentro.' },

  { id: 'clasico', character: 'nybu', name: 'Clásica', description: 'Moño, jersey con corazón y aire inocente.' },
  { id: 'gryffindor', character: 'nybu', name: 'Disfraz de Gryffindor', description: 'Túnica de escuela de magia, bufanda escarlata y dorada, y varita.' },
  { id: 'mimo', character: 'nybu', name: 'Mimo terrorífico', description: 'Cara blanca, sonrisa cosida y un silencio que da miedo.' },
  { id: 'muneca', character: 'nybu', edition: 'terror', name: 'Muñeca de porcelana', description: 'Cien años sentada en la estantería. Esta noche, por fin, se ha levantado.' },
  { id: 'astronauta', character: 'nybu', edition: 'clasica', name: 'Astronauta', description: 'Escafandra de pecera, moño ingrávido y una estrella cosida en el pecho.' },
  { id: 'hada', character: 'nybu', edition: 'dibujos', name: 'Hada del bosque', description: 'Alas de libélula, corona de flores y una varita que convierte las dudas en purpurina.' },
  { id: 'turista', character: 'nybu', edition: 'global', name: 'Turista intrépida', description: 'Cámara al cuello, sombrero de paja y un helado en cada país que visita.' },

  { id: 'clasico', character: 'eric', name: 'Clásico', description: 'Gorra, canas y biberón. No preguntes por el biberón.' },
  { id: 'cocker', character: 'eric', name: 'Cocker spaniel negro', description: 'Disfraz de cocker spaniel negro con orejas largas y onduladas.' },
  { id: 'banano', character: 'eric', name: 'Banano terrorífico', description: 'Un plátano maduro… demasiado maduro. Las manchas se mueven.' },
  { id: 'momia', character: 'eric', edition: 'terror', name: 'Momia de guardería', description: 'Tres mil años de sueño y sigue sin soltar el biberón. Ojo con la venda suelta.' },
  { id: 'cientifico', character: 'eric', edition: 'clasica', name: 'Profesor chiflado', description: 'Bata, pelo eléctrico y su gran invento: el biberón-matraz. Burbujea. No lo pruebes.' },
  { id: 'dragon', character: 'eric', edition: 'dibujos', name: 'Dragón bebé', description: 'Aún no escupe fuego, solo humito. Tiene horario de biberón y de siesta.' },
  { id: 'capitan', character: 'eric', edition: 'global', name: 'Capitán de barco', description: 'Ha dado la vuelta al mundo y por fin cambió de botella: ahora lleva un mensaje dentro.' },
];

export function skinsFor(character: CharacterId): SkinInfo[] {
  return SKINS.filter((s) => s.character === character);
}

export function isValidSkin(character: CharacterId, skin: unknown): skin is string {
  return typeof skin === 'string' && SKINS.some((s) => s.character === character && s.id === skin);
}

export type Expression =
  | 'normal'
  | 'pensativo'
  | 'asustado'
  | 'sorprendido'
  | 'feliz'
  | 'triste'
  | 'celebrando';

// ── Evaluación ───────────────────────────────────────────────
export type JudgeSource = 'ia' | 'cache' | 'local';

export interface Verdict {
  isValid: boolean;
  answerType: QuestionType;
  canonical: string;
  rarity: RarityId;
  points: number;
  originality: number; // 0..100
  explanation: string;
  flags: string[]; // 'ofensiva' | 'fuera_de_tema' | 'vacia' | 'manipulacion' | 'no_verificada' | 'rara'
  source: JudgeSource;
  /** Cuántas personas dieron la misma respuesta (solo informativo). */
  sameAnswers?: number;
  /** Total de respuestas a esta pregunta en este contexto. */
  totalAnswers?: number;
  evaluationId?: number;
  timedOut?: boolean;
}

// ── Modos ────────────────────────────────────────────────────
export type GameMode = 'daily' | 'endless' | 'archive' | 'pack' | 'multi';

export interface RunStartResponse {
  runId: string;
  mode: GameMode;
  edition: EditionId;
  total: number | null; // null = infinito
  lives: number | null;
  challengeNumber?: number;
  date?: string;
  packId?: string;
  ranked: boolean;
}

export interface ServedQuestion {
  index: number;
  question: QuestionPublic;
  deadline: number; // epoch ms del servidor
  serverNow: number;
  phase: Phase;
}

export interface AnswerResponse {
  verdict: Verdict;
  score: number;
  lives: number | null;
  finished: boolean;
}

export interface RunAnswerSummary {
  index: number;
  question: string;
  answer: string;
  verdict: Verdict;
}

export interface RunSummary {
  runId: string;
  mode: GameMode;
  edition: EditionId;
  score: number;
  answers: RunAnswerSummary[];
  ranked: boolean;
  date?: string;
  challengeNumber?: number;
  packId?: string;
  position?: number | null;
  totalPlayers?: number;
}

export interface LeaderboardEntry {
  name: string;
  character: CharacterId;
  score: number;
  isYou?: boolean;
}

// ── Multijugador (sincronización por sondeo HTTP) ────────────
export interface MultiPlayerState {
  id: string;
  name: string;
  character: CharacterId;
  skin: string;
  score: number;
  connected: boolean;
  answered: boolean;
  isHost: boolean;
}

export type MultiPhase = 'lobby' | 'question' | 'reveal' | 'final';

export interface MultiRoomState {
  code: string;
  phase: MultiPhase;
  players: MultiPlayerState[];
  questionIndex: number;
  total: number;
  packId: string | null;
  edition: EditionId;
}

export interface RevealRow {
  playerId: string;
  name: string;
  character: CharacterId;
  skin: string;
  answer: string;
  verdict: Verdict;
}

export type ServerMsg =
  | { t: 'joined'; you: string; room: MultiRoomState }
  | { t: 'room'; room: MultiRoomState }
  | { t: 'question'; index: number; question: QuestionPublic; deadline: number; serverNow: number; phase: Phase }
  | { t: 'verdict'; index: number; verdict: Verdict }
  | { t: 'reveal'; index: number; rows: RevealRow[]; nextAt: number; serverNow: number }
  | { t: 'final'; standings: MultiPlayerState[] }
  | { t: 'error'; message: string };

/** Instantánea que devuelve el servidor en cada sondeo o acción del multijugador. */
export interface MultiSnapshot {
  you: string;
  /** Número de partida dentro de la sala (cambia con «otra partida»). */
  game: number;
  room: MultiRoomState;
  serverNow: number;
  question?: { index: number; question: QuestionPublic; deadline: number; phase: Phase };
  myVerdict?: { index: number; verdict: Verdict };
  reveal?: { index: number; rows: RevealRow[]; nextAt: number };
  final?: { standings: MultiPlayerState[] };
}

// ── Utilidades ───────────────────────────────────────────────
export function normalizeAnswer(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9ñ\s]/g, ' ')
    .replace(/\b(el|la|los|las|un|una|unos|unas|en|de|del|al|a|mi|tu|su)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function challengeNumberFor(date: string): number {
  const d0 = Date.parse(LAUNCH_DATE + 'T00:00:00Z');
  const d1 = Date.parse(date + 'T00:00:00Z');
  return Math.floor((d1 - d0) / 86_400_000) + 1;
}

/** Fecha del desafío en horario de Madrid (el reinicio diario es a medianoche peninsular). */
export function todayKey(now = new Date()): string {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return fmt.format(now);
}
