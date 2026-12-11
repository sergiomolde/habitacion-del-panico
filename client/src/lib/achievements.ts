import type { CharacterId, GameMode, RunSummary, Verdict } from '@hdp/shared';
import { CHARACTER_IDS } from '@hdp/shared';
import { getProfile, updateProfile, type Profile } from './profile';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  secret?: boolean;
  icon: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_run', name: 'No has muerto todavía', description: 'Termina tu primera partida.', icon: '🕯️' },
  { id: 'expediente_x', name: 'Expediente X', description: 'Consigue una respuesta «Expediente secreto» (60).', icon: '🗂️' },
  { id: 'fuera', name: 'Fuera de la realidad', description: 'Consigue una respuesta de 85 puntos.', icon: '🌀' },
  { id: 'one_in_million', name: 'Uno entre un millón', description: 'Consigue 100 puntos en una respuesta.', icon: '💎' },
  { id: 'owner', name: 'Dueño de la habitación', description: 'Consigue 700 puntos en la habitación diaria.', icon: '🗝️' },
  { id: 'master', name: 'Maestro del pánico', description: 'Llega a 600 puntos en una partida de 7 preguntas.', icon: '🎭' },
  { id: 'night_survived', name: 'Sobreviviste a la noche', description: 'Responde 10 preguntas en Noche sin fin.', icon: '🌙' },
  { id: 'no_sleep', name: 'Insomnio crónico', description: 'Responde 25 preguntas en una sola Noche sin fin.', icon: '☕' },
  { id: 'door_opened', name: 'No deberías haber abierto esa puerta', description: 'Llega a la habitación del pánico en Noche sin fin.', icon: '🚪' },
  { id: 'streak3', name: 'Tercera noche', description: 'Juega la habitación diaria 3 días seguidos.', icon: '📼' },
  { id: 'streak7', name: 'Siete días', description: 'Juega la habitación diaria 7 días seguidos.', icon: '📺' },
  { id: 'first_victim', name: 'Primera víctima', description: 'Termina una partida con 0 puntos. Ocurre.', icon: '🪦' },
  { id: 'ghostface', name: 'Rápido como un cuchillo', description: 'Acierta en menos de 5 segundos.', icon: '🔪' },
  { id: 'last_second', name: 'Al filo del abismo', description: 'Acierta con menos de 2 segundos restantes.', icon: '⏱️' },
  { id: 'rare_streak', name: 'Racha paranormal', description: 'Tres respuestas seguidas de 60 o más.', icon: '👁️' },
  { id: 'clean_run', name: 'Sin una sola baja', description: 'Siete respuestas válidas en una partida.', icon: '🛡️' },
  { id: 'all_characters', name: 'Todos a la habitación', description: 'Juega con los cinco protagonistas.', icon: '🖐️' },
  { id: 'multiplayer', name: 'Nunca entres solo', description: 'Termina una partida multijugador.', icon: '👥' },
  { id: 'multi_win', name: 'Último en pie', description: 'Gana una partida multijugador.', icon: '🏆' },
  { id: 'archivist', name: 'Archivista', description: 'Rejuega un desafío del archivo.', icon: '📁' },
  { id: 'specialist', name: 'Especialista', description: 'Completa un pack de especialización.', icon: '🎓' },
  { id: 'appeal', name: 'Recurso al jurado', description: 'Recurre una decisión del jurado.', icon: '⚖️' },
  { id: 'veteran', name: 'Habitual de la casa', description: 'Juega 25 partidas.', icon: '🏚️' },
  // Secretos
  { id: 'room237', name: 'Conserje de la habitación 237', description: 'Llama a la puerta que nadie debería tocar.', secret: true, icon: '🛎️' },
  { id: 'a113', name: 'Aula A113', description: 'Encuentra la placa escondida.', secret: true, icon: '🖍️' },
  { id: 'phone', name: 'Llamada perdida', description: 'Contesta al teléfono que suena en la oscuridad.', secret: true, icon: '☎️' },
  { id: 'redrum', name: 'Al revés', description: 'Escribe la palabra que se lee en el espejo.', secret: true, icon: '🪞' },
];

export const ACH_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a])) as Record<string, Achievement>;

type Listener = (a: Achievement) => void;
const listeners = new Set<Listener>();
export function onAchievement(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function unlock(id: string): boolean {
  const a = ACH_BY_ID[id];
  if (!a || getProfile().achievements[id]) return false;
  updateProfile((p) => {
    p.achievements[id] = Date.now();
  });
  listeners.forEach((l) => l(a));
  return true;
}

/** Comprobaciones tras cada respuesta. */
export function checkAnswer(v: Verdict, elapsedMs: number, recentPoints: number[], answerText: string) {
  if (!v.isValid) return;
  if (v.points >= 60) unlock('expediente_x');
  if (v.points >= 85) unlock('fuera');
  if (v.points >= 100) unlock('one_in_million');
  if (elapsedMs < 5000) unlock('ghostface');
  if (elapsedMs > 23000 && elapsedMs <= 25000 + 2500) unlock('last_second');
  if (recentPoints.length >= 3 && recentPoints.slice(-3).every((p) => p >= 60)) unlock('rare_streak');
  if (/\bredrum\b/i.test(answerText)) unlock('redrum');
}

function addDay(date: string, d: number) {
  const x = new Date(date + 'T12:00:00Z');
  x.setUTCDate(x.getUTCDate() + d);
  return x.toISOString().slice(0, 10);
}

/** Registra una partida terminada en el perfil local y evalúa logros. */
export function recordRun(summary: RunSummary, character: CharacterId) {
  const mode: GameMode = summary.mode;
  const valid = summary.answers.filter((a) => a.verdict.isValid);
  const best = [...summary.answers].sort((a, b) => b.verdict.points - a.verdict.points)[0];

  updateProfile((p: Profile) => {
    const s = p.stats;
    s.gamesPlayed++;
    s.totalPoints += summary.score;
    s.answersTotal += summary.answers.length;
    s.answersValid += valid.length;
    for (const a of valid) s.rarity[a.verdict.rarity] = (s.rarity[a.verdict.rarity] ?? 0) + 1;
    const m = (s.byMode[mode] ??= { played: 0, best: 0, total: 0 });
    m.played++;
    m.total += summary.score;
    m.best = Math.max(m.best, summary.score);
    if (!s.charactersUsed.includes(character)) s.charactersUsed.push(character);
    if (mode === 'endless') s.endlessBestDepth = Math.max(s.endlessBestDepth, summary.answers.length);
    if (mode === 'daily' && summary.date) {
      if (s.lastDailyDate === addDay(summary.date, -1)) s.dailyStreak++;
      else if (s.lastDailyDate !== summary.date) s.dailyStreak = 1;
      s.lastDailyDate = summary.date;
      s.bestStreak = Math.max(s.bestStreak, s.dailyStreak);
    }
    p.history.unshift({
      runId: summary.runId,
      mode,
      date: summary.date,
      challengeNumber: summary.challengeNumber,
      packId: summary.packId,
      score: summary.score,
      questions: summary.answers.length,
      character,
      best: best && best.verdict.isValid
        ? { question: best.question, answer: best.answer, points: best.verdict.points, rarity: best.verdict.rarity }
        : undefined,
      ts: Date.now(),
    });
    p.history = p.history.slice(0, 60);
  });

  const p = getProfile();
  unlock('first_run');
  if (summary.score === 0) unlock('first_victim');
  if (mode !== 'endless' && summary.score >= 600) unlock('master');
  if (mode === 'daily' && summary.score >= 700) unlock('owner');
  if (mode !== 'endless' && summary.answers.length === 7 && valid.length === 7) unlock('clean_run');
  if (mode === 'endless' && summary.answers.length >= 10) unlock('night_survived');
  if (mode === 'endless' && summary.answers.length >= 25) unlock('no_sleep');
  if (mode === 'endless' && summary.answers.length >= 19) unlock('door_opened');
  if (mode === 'archive') unlock('archivist');
  if (mode === 'pack' && summary.answers.length === 7) unlock('specialist');
  if (p.stats.dailyStreak >= 3) unlock('streak3');
  if (p.stats.dailyStreak >= 7) unlock('streak7');
  if (p.stats.gamesPlayed >= 25) unlock('veteran');
  if (CHARACTER_IDS.every((c) => p.stats.charactersUsed.includes(c))) unlock('all_characters');
}

export function recordMultiplayer(score: number, won: boolean, character: CharacterId) {
  updateProfile((p) => {
    const m = (p.stats.byMode.multi ??= { played: 0, best: 0, total: 0 });
    m.played++;
    m.total += score;
    m.best = Math.max(m.best, score);
    p.stats.gamesPlayed++;
    p.stats.totalPoints += score;
    if (won) p.stats.multiWins++;
    if (!p.stats.charactersUsed.includes(character)) p.stats.charactersUsed.push(character);
  });
  unlock('multiplayer');
  if (won) unlock('multi_win');
  if (CHARACTER_IDS.every((c) => getProfile().stats.charactersUsed.includes(c))) unlock('all_characters');
}

export function discoverSecret(id: string) {
  updateProfile((p) => {
    if (!p.secrets.includes(id)) p.secrets.push(id);
  });
  return unlock(id);
}
