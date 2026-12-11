import type {
  AnswerResponse,
  CharacterId,
  EditionId,
  GameMode,
  LeaderboardEntry,
  MultiSnapshot,
  PackInfo,
  RunStartResponse,
  RunSummary,
  ServedQuestion,
} from '@hdp/shared';
import { getProfile, updateProfile } from './profile';
import { syncClock } from './clock';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function ensurePlayer(): Promise<string> {
  const p = getProfile();
  if (p.token) return p.token;
  const res = await fetch('/api/players', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: p.name || 'Anónimo', character: p.favorite }),
  });
  if (!res.ok) throw new ApiError(res.status, 'No se pudo abrir la puerta (registro)');
  const data = (await res.json()) as { id: string; token: string };
  updateProfile((d) => {
    d.playerId = data.id;
    d.token = data.token;
  });
  return data.token;
}

async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const token = await ensurePlayer();
  const res = await fetch('/api' + path, {
    ...init,
    headers: { 'content-type': 'application/json', 'x-player-token': token, ...(init.headers ?? {}) },
  });
  if (res.status === 401 && retry) {
    // El servidor no reconoce la identidad (p. ej. base de datos reiniciada): nueva identidad.
    updateProfile((d) => {
      d.token = null;
      d.playerId = null;
    });
    return request<T>(path, init, false);
  }
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new ApiError(res.status, body.error ?? 'Error inesperado');
  return body;
}

/** Versión elegida en el perfil: decide desafío, clasificaciones, packs y archivo. */
const ed = (): EditionId => getProfile().settings.edition;

const post = <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(body ?? {}) });

export interface ServerConfig {
  aiEnabled: boolean;
  judgeModel: string | null;
  serverNow: number;
  today: string;
  challengeNumber: number;
  adminEnabled: boolean;
}

export interface DailyStatus {
  date: string;
  challengeNumber: number;
  played: boolean;
  inProgress: boolean;
  runId: string | null;
  score: number | null;
}

export interface ArchiveItem {
  date: string;
  challengeNumber: number;
  players: number;
  best: number;
  average: number;
  yourScore: number | null;
  yourReplayBest: number | null;
}

export const api = {
  async config(): Promise<ServerConfig> {
    const t0 = Date.now();
    const res = await fetch('/api/config');
    const c = (await res.json()) as ServerConfig;
    syncClock(c.serverNow, t0, Date.now());
    return c;
  },
  ensurePlayer,
  updateMe: (name: string, character: CharacterId) => request('/players/me', { method: 'PATCH', body: JSON.stringify({ name, character }) }),
  // Público: no da de alta a nadie, pero si ya hay identidad la envía (el límite de peticiones cuenta por jugador, no por IP).
  packs: (edition: EditionId = ed()) => {
    const token = getProfile().token;
    return fetch(`/api/packs?edition=${edition}`, { headers: token ? { 'x-player-token': token } : {} }).then(
      (r) => r.json() as Promise<Array<PackInfo & { questions: number }>>,
    );
  },
  dailyStatus: () => request<DailyStatus>(`/daily/status?edition=${ed()}`),
  startRun: (mode: GameMode, character: CharacterId, opts: { packId?: string; date?: string } = {}) =>
    post<RunStartResponse>('/runs', { mode, character, edition: ed(), ...opts }),
  next: (runId: string) => post<ServedQuestion>(`/runs/${runId}/next`),
  answer: (runId: string, index: number, text: string) => post<AnswerResponse & { elapsedMs: number }>(`/runs/${runId}/answer`, { index, text }),
  timeout: (runId: string, index: number) => post<AnswerResponse>(`/runs/${runId}/timeout`, { index }),
  summary: (runId: string) => request<RunSummary>(`/runs/${runId}/summary`),
  appeal: (runId: string, index: number, comment = '') => post<{ ok: boolean }>('/appeals', { runId, index, comment }),
  dailyBoard: (date?: string) =>
    request<{ date: string; challengeNumber: number; entries: LeaderboardEntry[]; players: number; average: number }>(
      `/leaderboard/daily?edition=${ed()}${date ? `&date=${date}` : ''}`,
    ),
  endlessBoard: () => request<{ entries: LeaderboardEntry[] }>(`/leaderboard/endless?edition=${ed()}`),
  archive: () => request<ArchiveItem[]>(`/archive?edition=${ed()}`),
  // Multijugador: el servidor manda; el cliente solo sondea y envía acciones.
  multi: {
    create: (name: string, character: CharacterId, skin: string, packId: string | null) => post<MultiSnapshot>('/multi/rooms', { name, character, skin, packId, edition: ed() }),
    join: (code: string, name: string, character: CharacterId, skin: string) => post<MultiSnapshot>(`/multi/rooms/${encodeURIComponent(code)}/join`, { name, character, skin }),
    state: (code: string) => request<MultiSnapshot>(`/multi/rooms/${encodeURIComponent(code)}`, {}, false),
    pick: (code: string, character: CharacterId, skin: string) => post<MultiSnapshot>(`/multi/rooms/${encodeURIComponent(code)}/pick`, { character, skin }),
    start: (code: string) => post<MultiSnapshot>(`/multi/rooms/${encodeURIComponent(code)}/start`),
    answer: (code: string, index: number, text: string) => post<MultiSnapshot>(`/multi/rooms/${encodeURIComponent(code)}/answer`, { index, text }),
    again: (code: string) => post<MultiSnapshot>(`/multi/rooms/${encodeURIComponent(code)}/again`),
    leave: (code: string) => post<{ ok: boolean }>(`/multi/rooms/${encodeURIComponent(code)}/leave`),
  },
};

// ── Administración ───────────────────────────────────────────
let adminToken: string | null = sessionStorage.getItem('hdp.admin');

export const adminApi = {
  get loggedIn() {
    return !!adminToken;
  },
  async login(password: string) {
    const res = await fetch('/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password }) });
    const body = (await res.json()) as { token?: string; error?: string };
    if (!res.ok || !body.token) throw new ApiError(res.status, body.error ?? 'Error');
    adminToken = body.token;
    sessionStorage.setItem('hdp.admin', body.token);
  },
  logout() {
    adminToken = null;
    sessionStorage.removeItem('hdp.admin');
  },
  async call<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
    const res = await fetch('/api/admin' + path, {
      method,
      headers: { 'content-type': 'application/json', 'x-admin-token': adminToken ?? '' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (res.status === 401) this.logout();
    if (!res.ok) throw new ApiError(res.status, data.error ?? 'Error');
    return data;
  },
};
