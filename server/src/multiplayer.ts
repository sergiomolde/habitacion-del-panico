import { Router, type Response } from 'express';
import {
  asEdition,
  CHARACTER_IDS,
  DEFAULT_SKIN,
  isValidSkin,
  MAX_ANSWER_LENGTH,
  NETWORK_GRACE_MS,
  QUESTIONS_PER_RUN,
  SECONDS_PER_QUESTION,
  phaseForQuestion,
  type CharacterId,
  type EditionId,
  type MultiPhase,
  type MultiPlayerState,
  type MultiSnapshot,
  type RevealRow,
  type Verdict,
} from '@hdp/shared';
import { db, type Db } from './db.js';
import { judgeAnswer } from './judge/index.js';
import { pickBalanced } from './game/daily.js';
import { activeQuestions, getQuestion, toPublic, type QuestionRow } from './game/questionsRepo.js';
import { HttpError } from './game/runs.js';
import { clientIp, hashIp, rateLimit, requirePlayer, sanitizeName, allow, type AuthedRequest } from './security.js';

// ─────────────────────────────────────────────────────────────
// Multijugador sin WebSocket (compatible con funciones sin estado):
//  · La sala vive en Postgres (mp_rooms / mp_players / mp_answers).
//  · Cada cliente sondea ~1 vez por segundo; cada sondeo marca al jugador como conectado
//    y hace avanzar la máquina de estados según el reloj del SERVIDOR, dentro de una
//    transacción con la sala bloqueada (SELECT … FOR UPDATE): da igual qué instancia responda.
//  · Los puntos los decide el jurado en el servidor y se suman una sola vez (verdict IS NULL).
// ─────────────────────────────────────────────────────────────

const MAX_PLAYERS = 8;
const QUESTION_MS = SECONDS_PER_QUESTION * 1000;
const REVEAL_MS = 9000;
/** Sin sondear durante este tiempo = desconectado. */
const CONNECTED_MS = 6000;
/** En el vestíbulo, quien desaparece este tiempo sale de la sala. */
const LOBBY_DROP_MS = 15_000;
/** Espera máxima a evaluaciones en curso antes de revelar. */
const JUDGING_WAIT_MS = 15_000;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

interface RoomRow {
  code: string;
  host_id: string;
  phase: MultiPhase;
  pack_id: string | null;
  edition: EditionId;
  game: number;
  question_ids: string;
  idx: number;
  deadline: number;
  next_at: number;
}
interface PlayerRow {
  player_id: string;
  name: string;
  character: CharacterId;
  skin: string;
  score: number;
  joined_at: number;
  last_seen: number;
}
interface AnswerRow {
  player_id: string;
  text: string;
  verdict: string | null;
  created_at: number;
}

const asCharacter = (c: unknown): CharacterId => (CHARACTER_IDS.includes(c as CharacterId) ? (c as CharacterId) : 'sergio');
/** Aspecto validado contra el catálogo (si no encaja con el personaje, el clásico). */
const asSkin = (c: CharacterId, s: unknown): string => (isValidSkin(c, s) ? s : DEFAULT_SKIN);
const normCode = (c: unknown) => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

function timeoutVerdict(q: QuestionRow | null, explanation: string, flag: string): Verdict {
  return {
    isValid: false,
    answerType: q?.type ?? 'creativa',
    canonical: '',
    rarity: 'victima',
    points: 0,
    originality: 0,
    explanation,
    flags: [flag],
    source: 'local',
    timedOut: flag === 'tiempo',
  };
}

async function pickQuestions(packId: string | null, edition: EditionId): Promise<string[]> {
  const pool = await activeQuestions(packId ? { pack: packId } : { edition });
  if (packId) {
    return pool
      .map((q) => ({ q, r: Math.random() + q.difficulty }))
      .sort((a, b) => a.r - b.r)
      .slice(0, QUESTIONS_PER_RUN)
      .map((x) => x.q.id);
  }
  return pickBalanced(pool, `multi-${Date.now()}-${Math.random()}`, new Set()).map((q) => q.id);
}

/** Avanza la sala según el reloj del servidor. Idempotente: se puede llamar en cada sondeo. */
async function advance(code: string): Promise<void> {
  await db.tx(async (t) => {
    const room = await t.one<RoomRow>('SELECT * FROM mp_rooms WHERE code = ? FOR UPDATE', code);
    if (!room) return;
    const now = Date.now();
    let changed = false;

    if (room.phase === 'lobby') {
      const dropped = await t.run('DELETE FROM mp_players WHERE code = ? AND last_seen < ?', code, now - LOBBY_DROP_MS);
      if (dropped) {
        changed = true;
        await fixHost(t, room);
      }
    }

    if (room.phase === 'question') {
      const players = await t.all<PlayerRow>('SELECT * FROM mp_players WHERE code = ?', code);
      const answers = await t.all<AnswerRow>('SELECT player_id, text, verdict, created_at FROM mp_answers WHERE code = ? AND game = ? AND idx = ?', code, room.game, room.idx);
      const answered = new Set(answers.map((a) => a.player_id));
      const connected = players.filter((p) => now - p.last_seen < CONNECTED_MS);
      const allIn = connected.every((p) => answered.has(p.player_id));
      const timeUp = now > room.deadline + NETWORK_GRACE_MS;
      if (timeUp || allIn) {
        const judging = answers.some((a) => a.verdict === null);
        const waitedTooLong = now > room.deadline + NETWORK_GRACE_MS + JUDGING_WAIT_MS;
        if (!judging || waitedTooLong) {
          const q = await getQuestion((JSON.parse(room.question_ids) as string[])[room.idx]!);
          for (const p of players) {
            if (!answered.has(p.player_id)) {
              await t.run(
                'INSERT INTO mp_answers (code, game, idx, player_id, text, verdict, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING',
                code, room.game, room.idx, p.player_id, '',
                JSON.stringify(timeoutVerdict(q, 'Silencio absoluto. El reloj no perdona.', 'tiempo')), now,
              );
            }
          }
          // Evaluaciones que nunca terminaron (la función murió): cero puntos, sin bloquear la partida.
          await t.run(
            'UPDATE mp_answers SET verdict = ? WHERE code = ? AND game = ? AND idx = ? AND verdict IS NULL',
            JSON.stringify(timeoutVerdict(q, 'El jurado ha sufrido un apagón.', 'error')), code, room.game, room.idx,
          );
          room.phase = 'reveal';
          room.next_at = now + REVEAL_MS;
          changed = true;
        }
      }
    } else if (room.phase === 'reveal' && now >= room.next_at) {
      const total = (JSON.parse(room.question_ids) as string[]).length;
      if (room.idx + 1 >= total) {
        room.phase = 'final';
      } else {
        room.idx += 1;
        room.phase = 'question';
        room.deadline = now + QUESTION_MS;
      }
      changed = true;
    }

    if (changed) {
      await t.run(
        'UPDATE mp_rooms SET phase = ?, idx = ?, deadline = ?, next_at = ?, updated_at = ? WHERE code = ?',
        room.phase, room.idx, room.deadline, room.next_at, now, code,
      );
    }
  });
}

/** Si el anfitrión ya no está, el más antiguo hereda la sala; si no queda nadie, la sala desaparece. */
async function fixHost(t: Db, room: RoomRow) {
  const players = await t.all<PlayerRow>('SELECT * FROM mp_players WHERE code = ? ORDER BY joined_at', room.code);
  if (players.length === 0) {
    await t.run('DELETE FROM mp_rooms WHERE code = ?', room.code);
    return;
  }
  if (!players.some((p) => p.player_id === room.host_id)) {
    room.host_id = players[0]!.player_id;
    await t.run('UPDATE mp_rooms SET host_id = ? WHERE code = ?', room.host_id, room.code);
  }
}

async function snapshot(code: string, you: string): Promise<MultiSnapshot> {
  const room = await db.one<RoomRow>('SELECT * FROM mp_rooms WHERE code = ?', code);
  if (!room) throw new HttpError(404, 'Esa habitación no existe (o ya se la ha tragado la oscuridad).');
  const players = await db.all<PlayerRow>('SELECT * FROM mp_players WHERE code = ? ORDER BY joined_at', code);
  if (!players.some((p) => p.player_id === you)) throw new HttpError(403, 'No estás en esta habitación');
  const now = Date.now();
  const ids = JSON.parse(room.question_ids) as string[];
  const answers =
    room.phase === 'question' || room.phase === 'reveal'
      ? await db.all<AnswerRow>('SELECT player_id, text, verdict, created_at FROM mp_answers WHERE code = ? AND game = ? AND idx = ?', code, room.game, room.idx)
      : [];
  const byPlayer = new Map(answers.map((a) => [a.player_id, a]));

  const state: MultiPlayerState[] = players.map((p) => ({
    id: p.player_id,
    name: p.name,
    character: p.character,
    skin: p.skin ?? DEFAULT_SKIN,
    score: p.score,
    connected: now - p.last_seen < CONNECTED_MS,
    answered: room.phase === 'question' && byPlayer.has(p.player_id),
    isHost: p.player_id === room.host_id,
  }));
  const snap: MultiSnapshot = {
    you,
    game: room.game,
    serverNow: now,
    room: { code, phase: room.phase, players: state, questionIndex: room.idx, total: ids.length || QUESTIONS_PER_RUN, packId: room.pack_id, edition: asEdition(room.edition) },
  };
  if (room.phase === 'question' || room.phase === 'reveal') {
    const q = await getQuestion(ids[room.idx]!);
    if (q) snap.question = { index: room.idx, question: toPublic(q), deadline: room.deadline, phase: phaseForQuestion(room.idx, undefined, asEdition(room.edition)) };
    const mine = byPlayer.get(you);
    if (mine?.verdict) snap.myVerdict = { index: room.idx, verdict: JSON.parse(mine.verdict) as Verdict };
  }
  if (room.phase === 'reveal') {
    const rows: RevealRow[] = players
      .filter((p) => byPlayer.get(p.player_id)?.verdict)
      .map((p) => ({
        playerId: p.player_id,
        name: p.name,
        character: p.character,
        skin: p.skin ?? DEFAULT_SKIN,
        answer: byPlayer.get(p.player_id)!.text,
        verdict: JSON.parse(byPlayer.get(p.player_id)!.verdict!) as Verdict,
      }));
    snap.reveal = { index: room.idx, rows, nextAt: room.next_at };
  }
  if (room.phase === 'final') snap.final = { standings: [...state].sort((a, b) => b.score - a.score) };
  return snap;
}

// ── Rutas ────────────────────────────────────────────────────
export const multi = Router();
multi.use(requirePlayer);

function handle(res: Response, err: unknown) {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Algo se ha movido en la oscuridad. Inténtalo de nuevo.' });
}

const route =
  (fn: (req: AuthedRequest, code: string) => Promise<MultiSnapshot>) =>
  async (req: AuthedRequest, res: Response) => {
    try {
      res.json(await fn(req, normCode(req.params.code)));
    } catch (e) {
      handle(res, e);
    }
  };

multi.post('/rooms', rateLimit('room-create', 6, 6), route(async (req) => {
  if (!(await allow(`room-create-ip:${hashIp(clientIp(req))}`, 6, 6))) throw new HttpError(429, 'Has creado demasiadas habitaciones. Espera un poco.');
  const now = Date.now();
  const pack = req.body?.packId
    ? await db.one<{ id: string; edition: string }>('SELECT id, edition FROM packs WHERE id = ? AND active = 1', String(req.body.packId))
    : undefined;
  const packId = pack?.id ?? null;
  // Con pack, la versión es la del pack.
  const edition = asEdition(pack?.edition ?? req.body?.edition);
  for (let attempt = 0; attempt < 8; attempt++) {
    let code = '';
    for (let i = 0; i < 5; i++) code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    const created = await db.tx(async (t) => {
      const ok = await t.run(
        'INSERT INTO mp_rooms (code, host_id, pack_id, edition, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING',
        code, req.playerId!, packId, edition, now, now,
      );
      if (!ok) return false;
      const character = asCharacter(req.body?.character);
      await t.run(
        'INSERT INTO mp_players (code, player_id, name, character, skin, joined_at, last_seen) VALUES (?, ?, ?, ?, ?, ?, ?)',
        code, req.playerId!, sanitizeName(req.body?.name), character, asSkin(character, req.body?.skin), now, now,
      );
      return true;
    });
    if (created) return snapshot(code, req.playerId!);
  }
  throw new HttpError(503, 'No hay habitaciones libres ahora mismo. Inténtalo de nuevo.');
}));

multi.post('/rooms/:code/join', rateLimit('room-join', 30, 10), route(async (req, code) => {
  const now = Date.now();
  await db.tx(async (t) => {
    const room = await t.one<RoomRow>('SELECT * FROM mp_rooms WHERE code = ? FOR UPDATE', code);
    if (!room) throw new HttpError(404, 'Esa habitación no existe (o ya se la ha tragado la oscuridad).');
    const name = sanitizeName(req.body?.name);
    const character = asCharacter(req.body?.character);
    const skin = asSkin(character, req.body?.skin);
    const existing = await t.one<PlayerRow>('SELECT * FROM mp_players WHERE code = ? AND player_id = ?', code, req.playerId!);
    if (existing) {
      // Reincorporación (recarga, cambio de red…): conserva puntos y respuestas.
      await t.run(
        `UPDATE mp_players SET name = ?, character = CASE WHEN ? THEN ? ELSE character END,
           skin = CASE WHEN ? THEN ? ELSE skin END, last_seen = ? WHERE code = ? AND player_id = ?`,
        name, room.phase === 'lobby', character, room.phase === 'lobby', skin, now, code, req.playerId!,
      );
      return;
    }
    if (room.phase !== 'lobby') throw new HttpError(409, 'La partida ya ha empezado. La puerta está cerrada.');
    const n = (await t.one<{ n: number }>('SELECT COUNT(*) AS n FROM mp_players WHERE code = ?', code))!.n;
    if (n >= MAX_PLAYERS) throw new HttpError(409, 'La habitación está llena.');
    await t.run(
      'INSERT INTO mp_players (code, player_id, name, character, skin, joined_at, last_seen) VALUES (?, ?, ?, ?, ?, ?, ?)',
      code, req.playerId!, name, character, skin, now, now,
    );
    await t.run('UPDATE mp_rooms SET updated_at = ? WHERE code = ?', now, code);
  });
  return snapshot(code, req.playerId!);
}));

// Sondeo: ~1/s por jugador (con margen para varias pestañas y reintentos).
multi.get('/rooms/:code', rateLimit('room-poll', 150, 40), route(async (req, code) => {
  const seen = await db.run('UPDATE mp_players SET last_seen = ? WHERE code = ? AND player_id = ?', Date.now(), code, req.playerId!);
  if (!seen) {
    if (!(await db.one('SELECT 1 FROM mp_rooms WHERE code = ?', code))) {
      throw new HttpError(404, 'Esa habitación no existe (o ya se la ha tragado la oscuridad).');
    }
    throw new HttpError(403, 'No estás en esta habitación');
  }
  await advance(code);
  return snapshot(code, req.playerId!);
}));

multi.post('/rooms/:code/pick', rateLimit('room-action', 40, 15), route(async (req, code) => {
  const character = asCharacter(req.body?.character);
  await db.run(
    `UPDATE mp_players SET character = ?, skin = ? WHERE code = ? AND player_id = ?
       AND EXISTS (SELECT 1 FROM mp_rooms WHERE code = ? AND phase = 'lobby')`,
    character, asSkin(character, req.body?.skin), code, req.playerId!, code,
  );
  return snapshot(code, req.playerId!);
}));

multi.post('/rooms/:code/start', rateLimit('room-action', 40, 15), route(async (req, code) => {
  const cfg = await db.one<{ pack_id: string | null; edition: EditionId }>('SELECT pack_id, edition FROM mp_rooms WHERE code = ?', code);
  const questionIds = await pickQuestions(cfg?.pack_id ?? null, asEdition(cfg?.edition));
  await db.tx(async (t) => {
    const room = await t.one<RoomRow>('SELECT * FROM mp_rooms WHERE code = ? FOR UPDATE', code);
    if (!room) throw new HttpError(404, 'Esa habitación no existe.');
    if (room.host_id !== req.playerId) throw new HttpError(403, 'Solo quien creó la habitación puede empezar');
    if (room.phase !== 'lobby') return;
    const now = Date.now();
    await t.run('DELETE FROM mp_players WHERE code = ? AND last_seen < ?', code, now - CONNECTED_MS);
    const n = (await t.one<{ n: number }>('SELECT COUNT(*) AS n FROM mp_players WHERE code = ?', code))!.n;
    if (n < 2) throw new HttpError(409, 'Hacen falta al menos 2 personas. Nadie debería entrar solo.');
    if (questionIds.length < QUESTIONS_PER_RUN) throw new HttpError(409, 'Este pack no tiene suficientes preguntas.');
    await t.run('UPDATE mp_players SET score = 0 WHERE code = ?', code);
    await t.run(
      "UPDATE mp_rooms SET phase = 'question', game = game + 1, question_ids = ?, idx = 0, deadline = ?, next_at = 0, updated_at = ? WHERE code = ?",
      JSON.stringify(questionIds), now + QUESTION_MS, now, code,
    );
  });
  return snapshot(code, req.playerId!);
}));

multi.post('/rooms/:code/answer', rateLimit('room-answer', 20, 8), route(async (req, code) => {
  const now = Date.now();
  const index = Number(req.body?.index);
  const room = await db.one<RoomRow>('SELECT * FROM mp_rooms WHERE code = ?', code);
  if (!room) throw new HttpError(404, 'Esa habitación no existe.');
  if (room.phase !== 'question' || index !== room.idx) throw new HttpError(409, 'Esa pregunta ya no está activa');
  if (now > room.deadline + NETWORK_GRACE_MS) throw new HttpError(409, 'Tiempo agotado');
  const text = String(req.body?.text ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, MAX_ANSWER_LENGTH);

  // Reserva atómica de la respuesta: la clave primaria impide responder dos veces.
  const claimed = await db.run(
    `INSERT INTO mp_answers (code, game, idx, player_id, text, verdict, created_at)
     SELECT ?, ?, ?, ?, ?, NULL, ? WHERE EXISTS (SELECT 1 FROM mp_players WHERE code = ? AND player_id = ?)
     ON CONFLICT DO NOTHING`,
    code, room.game, index, req.playerId!, text, now, code, req.playerId!,
  );
  if (!claimed) throw new HttpError(409, 'Ya has respondido');

  const q = await getQuestion((JSON.parse(room.question_ids) as string[])[index]!);
  let verdict: Verdict;
  try {
    verdict =
      text && q
        ? await judgeAnswer(q, text, { countForRarity: true })
        : { ...timeoutVerdict(q, 'Te has quedado en blanco.', 'vacia'), timedOut: false };
  } catch {
    verdict = timeoutVerdict(q, 'El jurado ha sufrido un apagón.', 'error');
  }
  await db.tx(async (t) => {
    const set = await t.run(
      'UPDATE mp_answers SET verdict = ? WHERE code = ? AND game = ? AND idx = ? AND player_id = ? AND verdict IS NULL',
      JSON.stringify(verdict), code, room.game, index, req.playerId!,
    );
    if (set && verdict.points) {
      await t.run('UPDATE mp_players SET score = score + ? WHERE code = ? AND player_id = ?', verdict.points, code, req.playerId!);
    }
  });
  await advance(code);
  return snapshot(code, req.playerId!);
}));

multi.post('/rooms/:code/again', rateLimit('room-action', 40, 15), route(async (req, code) => {
  await db.tx(async (t) => {
    const room = await t.one<RoomRow>('SELECT * FROM mp_rooms WHERE code = ? FOR UPDATE', code);
    if (!room || room.host_id !== req.playerId || room.phase !== 'final') return;
    const now = Date.now();
    await t.run('DELETE FROM mp_players WHERE code = ? AND last_seen < ?', code, now - CONNECTED_MS);
    await t.run('UPDATE mp_players SET score = 0 WHERE code = ?', code);
    await t.run("UPDATE mp_rooms SET phase = 'lobby', question_ids = '[]', idx = 0, updated_at = ? WHERE code = ?", now, code);
  });
  return snapshot(code, req.playerId!);
}));

multi.post('/rooms/:code/leave', rateLimit('room-action', 40, 15), async (req: AuthedRequest, res) => {
  const code = normCode(req.params.code);
  try {
    await db.tx(async (t) => {
      const room = await t.one<RoomRow>('SELECT * FROM mp_rooms WHERE code = ? FOR UPDATE', code);
      if (!room) return;
      if (room.phase === 'lobby' || room.phase === 'final') {
        await t.run('DELETE FROM mp_players WHERE code = ? AND player_id = ?', code, req.playerId!);
        await fixHost(t, room);
      } else {
        // A mitad de partida se queda como desconectado (puede volver con el código).
        await t.run('UPDATE mp_players SET last_seen = 0 WHERE code = ? AND player_id = ?', code, req.playerId!);
      }
    });
    res.json({ ok: true });
  } catch (e) {
    handle(res, e);
  }
});

export async function multiplayerStats() {
  const since = Date.now() - CONNECTED_MS * 2;
  const r = await db.one<{ rooms: number; players: number }>(
    'SELECT COUNT(DISTINCT code) AS rooms, COUNT(*) AS players FROM mp_players WHERE last_seen > ?',
    since,
  );
  return { rooms: r?.rooms ?? 0, players: r?.players ?? 0 };
}
