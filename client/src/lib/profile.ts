import { useSyncExternalStore } from 'react';
import type { CharacterId, EditionId, GameMode, RarityId } from '@hdp/shared';

// ─────────────────────────────────────────────────────────────
// Perfil local. Todo vive en localStorage a través de un ProfileStore:
// para añadir cuentas y sincronización en la nube basta con implementar
// otro adaptador (ver CloudSyncAdapter) sin tocar las pantallas.
// ─────────────────────────────────────────────────────────────

export interface HistoryEntry {
  runId: string;
  mode: GameMode;
  date?: string;
  challengeNumber?: number;
  packId?: string;
  score: number;
  questions: number;
  character: CharacterId;
  best?: { question: string; answer: string; points: number; rarity: RarityId };
  ts: number;
}

export type TextSize = 100 | 115 | 130 | 150;

export interface Settings {
  sound: boolean;
  music: boolean;
  /** Volúmenes independientes (0–100). */
  sfxVolume: number;
  ambienceVolume: number;
  musicVolume: number;
  vhs: 0 | 1 | 2;
  reducedMotion: boolean;
  highContrast: boolean;
  /** Tamaño del texto en % del tamaño base. */
  textSize: TextSize;
  /** Versión del juego elegida (terror, clásica, dibujos o global). */
  edition: EditionId;
}

export interface Profile {
  version: 1;
  playerId: string | null;
  token: string | null;
  name: string;
  favorite: CharacterId;
  createdAt: number;
  onboarded: boolean;
  settings: Settings;
  stats: {
    gamesPlayed: number;
    totalPoints: number;
    answersTotal: number;
    answersValid: number;
    rarity: Partial<Record<RarityId, number>>;
    byMode: Partial<Record<GameMode, { played: number; best: number; total: number }>>;
    dailyStreak: number;
    bestStreak: number;
    lastDailyDate: string | null;
    charactersUsed: CharacterId[];
    multiWins: number;
    endlessBestDepth: number;
  };
  achievements: Record<string, number>;
  /** Aspecto equipado por personaje (ausente = clásico). */
  skins: Partial<Record<CharacterId, string>>;
  secrets: string[];
  history: HistoryEntry[];
}

export interface ProfileStore {
  load(): Profile | null;
  save(p: Profile): void;
  clear(): void;
}

/** Punto de extensión para cuentas en la nube (Supabase, Firebase…). */
export interface CloudSyncAdapter {
  pull(playerId: string): Promise<Partial<Profile> | null>;
  push(profile: Profile): Promise<void>;
}

const KEY = 'hdp.profile.v1';

export const localProfileStore: ProfileStore = {
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as Profile) : null;
    } catch {
      return null;
    }
  },
  save(p) {
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
    } catch {
      /* almacenamiento lleno o privado: el juego sigue funcionando en memoria */
    }
  },
  clear() {
    localStorage.removeItem(KEY);
  },
};

export function defaultProfile(): Profile {
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    version: 1,
    playerId: null,
    token: null,
    name: '',
    favorite: 'sergio',
    createdAt: Date.now(),
    onboarded: false,
    settings: {
      sound: true,
      music: false,
      sfxVolume: 80,
      ambienceVolume: 60,
      musicVolume: 50,
      vhs: 1,
      reducedMotion: reduced,
      highContrast: typeof matchMedia !== 'undefined' && matchMedia('(prefers-contrast: more)').matches,
      textSize: 100,
      edition: 'terror',
    },
    stats: {
      gamesPlayed: 0,
      totalPoints: 0,
      answersTotal: 0,
      answersValid: 0,
      rarity: {},
      byMode: {},
      dailyStreak: 0,
      bestStreak: 0,
      lastDailyDate: null,
      charactersUsed: [],
      multiWins: 0,
      endlessBestDepth: 0,
    },
    achievements: {},
    skins: {},
    secrets: [],
    history: [],
  };
}

const store: ProfileStore = localProfileStore;

/** Completa perfiles guardados por versiones anteriores con los campos nuevos. */
export function migrateProfile(saved: Partial<Profile> | null): Profile {
  const base = defaultProfile();
  if (!saved) return base;
  return {
    ...base,
    ...saved,
    settings: { ...base.settings, ...(saved.settings ?? {}) },
    stats: { ...base.stats, ...(saved.stats ?? {}) },
    skins: { ...(saved.skins ?? {}) },
  };
}

let current: Profile = migrateProfile(store.load());
const listeners = new Set<() => void>();

export function getProfile(): Profile {
  return current;
}

export function updateProfile(fn: (p: Profile) => Profile | void) {
  const draft: Profile = structuredClone(current);
  const result = fn(draft);
  current = result ?? draft;
  store.save(current);
  listeners.forEach((l) => l());
}

export function resetProfile() {
  store.clear();
  current = defaultProfile();
  listeners.forEach((l) => l());
}

export function useProfile(): Profile {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
    // También al rasterizar personajes con renderToStaticMarkup (tarjeta para compartir).
    () => current,
  );
}

export function averageScore(p: Profile): number {
  return p.stats.gamesPlayed ? Math.round(p.stats.totalPoints / p.stats.gamesPlayed) : 0;
}
