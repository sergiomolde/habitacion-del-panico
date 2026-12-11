import { PHASES_BY_EDITION, type Phase, type SceneSet } from '@hdp/shared';
import { getProfile } from './profile';

// ─────────────────────────────────────────────────────────────
// Motor de sonido 100 % sintetizado (Web Audio): sin ficheros, sin
// licencias. Cada versión suena distinto: terror (drones y latidos),
// clásica (plató de concurso) y dibujos (xilófono, muelles y pitos).
// Ambiente propio para cada estancia, aviso de poco tiempo, efectos y
// música opcional. En la global suena el escenario que se ve.
// Tres canales con volumen independiente: efectos, ambiente y música.
// ─────────────────────────────────────────────────────────────

type Bus = 'sfx' | 'ambience' | 'music';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const buses: Partial<Record<Bus, GainNode>> = {};
let ambience: { nodes: AudioNode[]; gain: GainNode; stop: () => void } | null = null;
let heartbeatTimer: number | null = null;
let musicTimer: number | null = null;
let currentPhase = 0;
/** Escenario que suena ahora (en partida); fuera de ella, el de la versión elegida. */
let currentSet: SceneSet | null = null;
/** Versión de la sala multijugador en la que se está (fuera de la partida). */
let roomSet: SceneSet | null = null;

const soundSet = (): SceneSet => currentSet ?? roomSet ?? PHASES_BY_EDITION[getProfile().settings.edition][0]!.set;

/** En una sala multijugador los efectos siguen su versión, no la del perfil (null al salir). */
export function setSoundSet(set: SceneSet | null) {
  roomSet = set;
}

function ac(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(ctx.destination);
    for (const b of ['sfx', 'ambience', 'music'] as Bus[]) {
      const g = ctx.createGain();
      g.connect(master);
      buses[b] = g;
    }
    applyVolumes();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Volumen percibido: curva cuadrática para que el deslizador sea progresivo. */
const curve = (v: number) => Math.pow(Math.max(0, Math.min(100, v)) / 100, 2);

/** Aplica los volúmenes del perfil (se llama al cambiar los ajustes). */
export function applyVolumes() {
  if (!ctx) return;
  const s = getProfile().settings;
  const t = ctx.currentTime;
  const set = (b: Bus, on: boolean, v: number) => buses[b]?.gain.setTargetAtTime(on ? curve(v) : 0, t, 0.05);
  set('sfx', s.sound, s.sfxVolume);
  set('ambience', s.sound, s.ambienceVolume);
  set('music', s.music, s.musicVolume);
}

const out = (b: Bus) => buses[b] ?? master!;

function noiseBuffer(c: AudioContext, seconds = 2): AudioBuffer {
  const buf = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02; // ruido marrón
    d[i] = last * 3.5;
  }
  return buf;
}

function env(g: GainNode, t: number, a: number, peak: number, r: number) {
  g.gain.cancelScheduledValues(t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + r);
}

function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.2, when = 0, glideTo?: number, bus: Bus = 'sfx') {
  const c = ac();
  if (!c || !master) return;
  const t = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
  env(g, t, 0.01, vol, dur);
  o.connect(g).connect(out(bus));
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noiseBurst(dur: number, vol: number, filterFreq: number, when = 0, q = 1, type: BiquadFilterType = 'bandpass', sweepTo?: number, bus: Bus = 'sfx') {
  const c = ac();
  if (!c || !master) return;
  const t = c.currentTime + when;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, Math.max(0.2, dur + 0.1));
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(filterFreq, t);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  f.Q.value = q;
  const g = c.createGain();
  env(g, t, 0.02, vol, dur);
  src.connect(f).connect(g).connect(out(bus));
  src.start(t);
  src.stop(t + dur + 0.1);
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]!;
const A: Bus = 'ambience';

export type Sfx = 'click' | 'submit' | 'tick' | 'stamp' | 'good' | 'great' | 'bad' | 'door' | 'phone' | 'achievement' | 'whoosh' | 'static' | 'heartbeat';

export function sfx(name: Sfx) {
  if (!getProfile().settings.sound) return;
  const set = soundSet();
  if (set === 'clasica') return sfxClasica(name);
  if (set === 'dibujos') return sfxDibujos(name);
  sfxTerror(name);
}

function sfxTerror(name: Sfx) {
  switch (name) {
    case 'click':
      tone(880, 0.05, 'triangle', 0.05);
      break;
    case 'submit':
      tone(220, 0.12, 'square', 0.05);
      tone(330, 0.12, 'square', 0.04, 0.06);
      break;
    case 'tick':
      noiseBurst(0.03, 0.15, 3000, 0, 8);
      break;
    case 'stamp':
      noiseBurst(0.12, 0.6, 180, 0, 1, 'lowpass');
      tone(70, 0.18, 'sine', 0.4);
      break;
    case 'good':
      tone(392, 0.25, 'triangle', 0.12);
      tone(523, 0.35, 'triangle', 0.1, 0.1);
      break;
    case 'great':
      [392, 494, 587, 784].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, i * 0.08));
      noiseBurst(0.6, 0.08, 6000, 0.2, 0.5, 'highpass');
      break;
    case 'bad':
      tone(160, 0.5, 'sawtooth', 0.08, 0, 70);
      break;
    case 'door':
      noiseBurst(0.9, 0.25, 400, 0, 12, 'bandpass', 900);
      tone(90, 0.6, 'sine', 0.2, 0.3, 50);
      break;
    case 'phone':
      for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) {
        tone(440, 0.045, 'square', 0.05, r * 1.0 + i * 0.05);
        tone(480, 0.045, 'square', 0.05, r * 1.0 + i * 0.05 + 0.025);
      }
      break;
    case 'achievement':
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'sine', 0.08, i * 0.09));
      break;
    case 'whoosh':
      noiseBurst(0.5, 0.25, 300, 0, 2, 'bandpass', 2500);
      break;
    case 'static':
      noiseBurst(0.4, 0.15, 5000, 0, 0.3, 'highpass');
      break;
    case 'heartbeat':
      tone(55, 0.12, 'sine', 0.5);
      tone(50, 0.14, 'sine', 0.4, 0.18);
      break;
  }
}


// Plató de concurso: campanas, zumbador, redoble y aplausos.
const applause = (dur = 1.6, vol = 0.12, when = 0, bus: Bus = 'sfx') => {
  for (let i = 0; i < dur * 22; i++) noiseBurst(0.05, vol * rnd(0.4, 1), rnd(1500, 3200), when + i / 22 + rnd(0, 0.04), 2, 'bandpass', undefined, bus);
};
const drumroll = (dur = 1, vol = 0.1, when = 0, bus: Bus = 'sfx') => {
  for (let i = 0; i < dur * 28; i++) noiseBurst(0.04, vol * (0.5 + i / (dur * 56)), 900, when + i / 28, 1.5, 'bandpass', undefined, bus);
};
const ding = (f: number, vol = 0.1, when = 0, bus: Bus = 'sfx') => [1, 2.4, 4.1].forEach((m, i) => tone(f * m, 1.2 - i * 0.3, 'sine', vol / (i + 1.5), when, undefined, bus));

function sfxClasica(name: Sfx) {
  switch (name) {
    case 'click':
      tone(1200, 0.04, 'sine', 0.05);
      break;
    case 'submit':
      ding(660, 0.07);
      break;
    case 'tick':
      tone(1800, 0.03, 'square', 0.03);
      break;
    case 'stamp': // respuesta registrada: «clac» del pulsador
      noiseBurst(0.06, 0.3, 1200, 0, 3, 'bandpass');
      tone(520, 0.12, 'triangle', 0.08);
      break;
    case 'good':
      ding(784, 0.1);
      ding(988, 0.08, 0.12);
      break;
    case 'great':
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'sawtooth', 0.035, i * 0.11));
      [523, 659, 784].forEach((f) => tone(f, 1.1, 'triangle', 0.06, 0.5));
      applause(1.4, 0.08, 0.3);
      break;
    case 'bad': // zumbador de error
      tone(110, 0.55, 'square', 0.06);
      tone(117, 0.55, 'square', 0.05);
      break;
    case 'door': // cambio de escenario: redoble y platillo
      drumroll(0.8, 0.1);
      noiseBurst(0.9, 0.12, 7000, 0.8, 0.5, 'highpass');
      break;
    case 'phone':
      [784, 988, 1175, 988].forEach((f, i) => tone(f, 0.16, 'triangle', 0.07, i * 0.15));
      break;
    case 'achievement':
      [659, 784, 988, 1319].forEach((f, i) => ding(f, 0.07, i * 0.1));
      break;
    case 'whoosh':
      noiseBurst(0.4, 0.15, 800, 0, 2, 'bandpass', 3000);
      break;
    case 'static': // murmullo del público
      noiseBurst(0.5, 0.08, 900, 0, 1.5, 'bandpass', 700);
      break;
    case 'heartbeat': // reloj de concurso
      tone(1500, 0.03, 'square', 0.04);
      break;
  }
}

// Dibujos animados: xilófono, muelles, pito de émbolo y «bonk».
const xylo = (f: number, vol = 0.1, when = 0, bus: Bus = 'sfx') => {
  tone(f, 0.25, 'sine', vol, when, undefined, bus);
  tone(f * 4, 0.06, 'sine', vol / 3, when, undefined, bus);
};
const boing = (from = 180, to = 420, when = 0, bus: Bus = 'sfx') => {
  const c = ac();
  if (!c || !master) return;
  const t = c.currentTime + when;
  const o = c.createOscillator();
  const lfo = c.createOscillator();
  const lg = c.createGain();
  const g = c.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + 0.35);
  lfo.frequency.value = 18;
  lg.gain.value = 40;
  lfo.connect(lg).connect(o.frequency);
  env(g, t, 0.01, 0.12, 0.45);
  o.connect(g).connect(out(bus));
  o.start(t);
  lfo.start(t);
  o.stop(t + 0.5);
  lfo.stop(t + 0.5);
};
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];

function sfxDibujos(name: Sfx) {
  switch (name) {
    case 'click':
      tone(900, 0.05, 'sine', 0.06, 0, 1400);
      break;
    case 'submit':
      boing(220, 520);
      break;
    case 'tick':
      tone(1100, 0.04, 'triangle', 0.05);
      break;
    case 'stamp': // «bonk»
      tone(300, 0.18, 'sine', 0.18, 0, 90);
      noiseBurst(0.05, 0.15, 500, 0, 2, 'lowpass');
      break;
    case 'good':
      [0, 4, 7].forEach((st, i) => xylo(523 * Math.pow(2, st / 12), 0.1, i * 0.08));
      break;
    case 'great':
      PENTA.forEach((st, i) => xylo(523 * Math.pow(2, st / 12), 0.08, i * 0.05));
      [0, 0.1, 0.2].forEach((w) => tone(rnd(2200, 3200), 0.4, 'sine', 0.03, 0.45 + w));
      break;
    case 'bad': // trombón triste «wah wah»
      [392, 370, 349].forEach((f, i) => tone(f, 0.35, 'sawtooth', 0.045, i * 0.32, f * 0.96));
      tone(330, 0.8, 'sawtooth', 0.045, 0.96, 300);
      break;
    case 'door': // pito de émbolo hacia arriba y «pop»
      tone(500, 0.5, 'sine', 0.08, 0, 1800);
      tone(1200, 0.06, 'sine', 0.1, 0.55, 600);
      break;
    case 'phone':
      [0, 7, 12, 7].forEach((st, i) => xylo(659 * Math.pow(2, st / 12), 0.08, i * 0.12));
      break;
    case 'achievement':
      PENTA.slice(2).forEach((st, i) => xylo(784 * Math.pow(2, st / 12), 0.07, i * 0.06));
      break;
    case 'whoosh': // carrerilla
      noiseBurst(0.35, 0.18, 600, 0, 3, 'bandpass', 3500);
      break;
    case 'static':
      boing(140, 300);
      break;
    case 'heartbeat': // tic-tac de dibujos
      tone(Math.random() < 0.5 ? 900 : 700, 0.06, 'triangle', 0.08);
      break;
  }
}

/**
 * Cada estancia tiene su propio paisaje sonoro: un dron de fondo, «aire»
 * filtrado y sucesos puntuales aleatorios (goteos, crujidos, pasos…).
 * La tensión sube con cada fase.
 */
interface AmbienceDef {
  drone: number; // Hz del dron grave
  detune: number; // batido entre osciladores
  air: { freq: number; vol: number; lfo: number; type: BiquadFilterType };
  hum?: number; // zumbido eléctrico (Hz)
  /** Acorde suave (múltiplos de `drone`) en lugar del dron inquietante: clásica y dibujos. */
  chord?: number[];
  events: Array<{ every: [number, number]; play: () => void }>;
}


const drip = () => {
  const f = rnd(900, 1500);
  tone(f, 0.08, 'sine', 0.06, 0, f * 0.55, A);
  tone(f * 1.8, 0.05, 'sine', 0.02, 0.32, f, A);
};
const creak = () => noiseBurst(rnd(0.5, 1.1), 0.07, rnd(250, 500), 0, 18, 'bandpass', rnd(600, 1100), A);
const step = (n = 3) => {
  for (let i = 0; i < n; i++) {
    noiseBurst(0.09, 0.12, 140, i * 0.55, 1, 'lowpass', undefined, A);
    tone(60, 0.1, 'sine', 0.08, i * 0.55, undefined, A);
  }
};
const knock = () => [0, 0.22, 0.44].forEach((w) => noiseBurst(0.06, 0.18, 220, w, 2, 'lowpass', undefined, A));
const buzz = () => tone(120, rnd(0.2, 0.6), 'sawtooth', 0.025, 0, undefined, A);
const chime = () => tone(pick([987, 1046, 1174]), 1.8, 'sine', 0.025, 0, undefined, A);
const whisper = () => noiseBurst(rnd(0.8, 1.4), 0.05, rnd(2500, 4000), 0, 4, 'bandpass', rnd(1500, 3000), A);
const rocking = () => [0, 1.2].forEach((w) => noiseBurst(0.4, 0.06, 380, w, 14, 'bandpass', 520, A));
const heartbeatFar = () => [0, 0.2].forEach((w, i) => tone(48, 0.14, 'sine', i ? 0.12 : 0.16, w, undefined, A));
const bell = () => [1, 2.76, 5.4].forEach((m, i) => tone(110 * m, 2.5 - i * 0.6, 'sine', 0.04 / (i + 1), 0, undefined, A));

const TERROR_AMBIENCES: Record<number, AmbienceDef> = {
  // 1 · La habitación: casi silencio, nevera lejana y algún crujido.
  1: { drone: 55, detune: 0.3, air: { freq: 320, vol: 0.025, lfo: 0.06, type: 'lowpass' }, hum: 50, events: [{ every: [9, 16], play: creak }] },
  // 2 · El hotel: pasillo con moqueta, ascensor que suena y pasos.
  2: { drone: 52, detune: 0.5, air: { freq: 420, vol: 0.035, lfo: 0.08, type: 'lowpass' }, events: [{ every: [10, 18], play: chime }, { every: [12, 22], play: () => step(4) }] },
  // 3 · El sótano: goteo constante, tubería y bombilla que chisporrotea.
  3: { drone: 47, detune: 0.8, air: { freq: 260, vol: 0.04, lfo: 0.05, type: 'lowpass' }, hum: 60, events: [{ every: [2.5, 6], play: drip }, { every: [7, 14], play: buzz }] },
  // 4 · Sala de interrogatorios: fluorescente, silencio tenso y golpes en el cristal.
  4: { drone: 50, detune: 0.2, air: { freq: 900, vol: 0.012, lfo: 0.03, type: 'bandpass' }, hum: 100, events: [{ every: [11, 20], play: knock }, { every: [6, 12], play: buzz }] },
  // 5 · La casa maldita: viento, mecedora y susurros.
  5: { drone: 44, detune: 1.2, air: { freq: 700, vol: 0.05, lfo: 0.12, type: 'bandpass' }, events: [{ every: [6, 12], play: rocking }, { every: [9, 17], play: whisper }, { every: [12, 20], play: creak }] },
  // 6 · La pesadilla: dron disonante y un corazón que no es el tuyo.
  6: { drone: 41, detune: 2.2, air: { freq: 500, vol: 0.05, lfo: 0.2, type: 'bandpass' }, events: [{ every: [4, 8], play: heartbeatFar }, { every: [8, 15], play: whisper }] },
  // 7 · La habitación del pánico: campana grave, golpes y todo a la vez.
  7: { drone: 37, detune: 3, air: { freq: 600, vol: 0.06, lfo: 0.3, type: 'bandpass' }, events: [{ every: [8, 14], play: bell }, { every: [5, 10], play: knock }, { every: [3.5, 7], play: heartbeatFar }] },
};

// ── Sonidos de ambiente de la clásica ──
const murmur = () => noiseBurst(rnd(1.5, 2.5), 0.05, rnd(500, 900), 0, 1.2, 'bandpass', rnd(600, 1000), A);
const clap = () => applause(rnd(1.2, 2), 0.05, 0, A);
const clockTick = () => [0, 1].forEach((w, i) => tone(i ? 1400 : 1700, 0.03, 'square', 0.015, w, undefined, A));
const page = () => noiseBurst(0.35, 0.05, 3500, 0, 1, 'highpass', 6000, A);
const bubble = () => {
  const f = rnd(300, 700);
  tone(f, 0.12, 'sine', 0.05, 0, f * 2.2, A);
};
const beep = () => [0, 0.18].forEach((w) => tone(pick([1320, 1568, 1760]), 0.08, 'sine', 0.03, w, undefined, A));
const whistle = () => tone(2600, 0.5, 'sine', 0.035, 0, 2500, A);
const bassDrum = () => [0, 0.5, 1].forEach((w) => tone(70, 0.2, 'sine', 0.12, w, 45, A));
const footstepEcho = () => [0, 0.6, 1.2].forEach((w) => noiseBurst(0.1, 0.06, 800, w, 3, 'bandpass', undefined, A));
const sparkle = () => [0, 0.12, 0.24].forEach((w) => tone(rnd(1800, 2800), 0.6, 'sine', 0.012, w, undefined, A));
const motor = () => tone(90, 1.4, 'sawtooth', 0.012, 0, 130, A);
const roll = () => drumroll(rnd(0.8, 1.4), 0.05, 0, A);

const CLASICA_AMBIENCES: Record<number, AmbienceDef> = {
  // 1 · El plató: público que murmura, algún aplauso y focos que zumban.
  1: { drone: 130.8, detune: 0, chord: [1, 1.26, 1.5], air: { freq: 800, vol: 0.02, lfo: 0.05, type: 'bandpass' }, hum: 100, events: [{ every: [5, 9], play: murmur }, { every: [14, 24], play: clap }] },
  // 2 · La biblioteca: reloj de pared, páginas y silencio.
  2: { drone: 110, detune: 0, chord: [1, 1.5, 2], air: { freq: 300, vol: 0.012, lfo: 0.03, type: 'lowpass' }, events: [{ every: [2, 2], play: clockTick }, { every: [7, 13], play: page }] },
  // 3 · El laboratorio: burbujas y pitidos de aparatos.
  3: { drone: 146.8, detune: 0, chord: [1, 1.26, 1.5], air: { freq: 500, vol: 0.012, lfo: 0.1, type: 'lowpass' }, hum: 120, events: [{ every: [0.8, 2.2], play: bubble }, { every: [5, 10], play: beep }] },
  // 4 · El estadio: la grada ruge, bombo y silbato.
  4: { drone: 98, detune: 0, chord: [1, 1.5, 2], air: { freq: 700, vol: 0.05, lfo: 0.15, type: 'bandpass' }, events: [{ every: [6, 11], play: bassDrum }, { every: [12, 20], play: whistle }, { every: [9, 15], play: clap }] },
  // 5 · El museo: pasos con eco y una campanilla lejana.
  5: { drone: 87.3, detune: 0, chord: [1, 1.5, 2.52], air: { freq: 400, vol: 0.015, lfo: 0.04, type: 'lowpass' }, events: [{ every: [8, 14], play: footstepEcho }, { every: [12, 20], play: chime }] },
  // 6 · El observatorio: brisa nocturna, destellos y el motor de la cúpula.
  6: { drone: 116.5, detune: 0, chord: [1, 1.5, 2.24], air: { freq: 600, vol: 0.03, lfo: 0.08, type: 'bandpass' }, events: [{ every: [4, 8], play: sparkle }, { every: [14, 22], play: motor }] },
  // 7 · La gran final: redobles, público expectante y aplausos.
  7: { drone: 130.8, detune: 0, chord: [1, 1.26, 1.5, 2], air: { freq: 900, vol: 0.035, lfo: 0.2, type: 'bandpass' }, events: [{ every: [7, 12], play: roll }, { every: [6, 10], play: murmur }, { every: [10, 16], play: clap }] },
};

// ── Sonidos de ambiente de los dibujos ──
const musicBox = () => [0, 0.25, 0.5].forEach((w) => xylo(pick([1047, 1175, 1319, 1568, 1760]), 0.025, w, A));
const squeak = () => tone(rnd(1200, 1600), 0.15, 'sine', 0.03, 0, rnd(1800, 2400), A);
const windup = () => { for (let i = 0; i < 6; i++) noiseBurst(0.02, 0.06, 3000, i * 0.07, 6, 'bandpass', undefined, A); };
const bird = () => [0, 0.14, 0.28].forEach((w) => tone(rnd(2200, 3000), 0.1, 'sine', 0.025, w, rnd(3200, 3800), A));
const cricket = () => { for (let i = 0; i < 5; i++) tone(4200, 0.03, 'square', 0.006, i * 0.06, undefined, A); };
const owl = () => [0, 0.45].forEach((w) => tone(392, 0.35, 'sine', 0.04, w, 349, A));
const whale = () => tone(rnd(180, 240), 2.2, 'sine', 0.03, 0, rnd(300, 380), A);
const snore = () => noiseBurst(1.6, 0.06, 180, 0, 2, 'bandpass', 380, A);
const flap = () => [0, 0.15, 0.3].forEach((w) => noiseBurst(0.08, 0.04, 900, w, 1, 'bandpass', undefined, A));
const ping = () => tone(rnd(1400, 2000), 0.9, 'sine', 0.025, 0, rnd(700, 900), A);
const beepBoop = () => [0, 0.12, 0.24].forEach((w) => tone(pick([660, 880, 990, 1320]), 0.07, 'square', 0.012, w, undefined, A));
const gear = () => { for (let i = 0; i < 4; i++) noiseBurst(0.03, 0.08, 1500, i * 0.18, 4, 'bandpass', undefined, A); };
const scribble = () => noiseBurst(rnd(0.6, 1), 0.035, 4000, 0, 2, 'bandpass', 2500, A);
const projector = () => { for (let i = 0; i < 18; i++) noiseBurst(0.015, 0.04, 2500, i * 0.042, 3, 'bandpass', undefined, A); };

const DIBUJOS_AMBIENCES: Record<number, AmbienceDef> = {
  // 1 · El cuarto de juegos: caja de música, juguetes que chirrían y cuerda.
  1: { drone: 174.6, detune: 0, chord: [1, 1.26, 1.5], air: { freq: 400, vol: 0.008, lfo: 0.05, type: 'lowpass' }, events: [{ every: [5, 9], play: musicBox }, { every: [9, 15], play: squeak }, { every: [13, 20], play: windup }] },
  // 2 · El bosque encantado: pájaros, grillos y un búho.
  2: { drone: 130.8, detune: 0, chord: [1, 1.5, 2.52], air: { freq: 800, vol: 0.02, lfo: 0.08, type: 'bandpass' }, events: [{ every: [3, 7], play: bird }, { every: [2, 4], play: cricket }, { every: [14, 22], play: owl }] },
  // 3 · El fondo del mar: burbujas, agua y un cántico de ballena.
  3: { drone: 110, detune: 0, chord: [1, 1.5, 2], air: { freq: 250, vol: 0.05, lfo: 0.06, type: 'lowpass' }, events: [{ every: [0.7, 2], play: bubble }, { every: [12, 20], play: whale }] },
  // 4 · El castillo: el dragón ronca, banderas al viento y pájaros.
  4: { drone: 98, detune: 0, chord: [1, 1.26, 1.5], air: { freq: 600, vol: 0.025, lfo: 0.1, type: 'bandpass' }, events: [{ every: [6, 9], play: snore }, { every: [8, 14], play: flap }, { every: [10, 16], play: bird }] },
  // 5 · El espacio: destellos, señales de radio y pitidos de la nave.
  5: { drone: 123.5, detune: 0, chord: [1, 1.5, 2.24, 3], air: { freq: 1200, vol: 0.01, lfo: 0.04, type: 'bandpass' }, events: [{ every: [4, 7], play: ping }, { every: [6, 11], play: beepBoop }, { every: [5, 9], play: sparkle }] },
  // 6 · La guarida del villano: engranajes, máquinas y pitidos.
  6: { drone: 82.4, detune: 0, chord: [1, 1.19, 1.5], air: { freq: 300, vol: 0.02, lfo: 0.15, type: 'lowpass' }, hum: 60, events: [{ every: [3, 6], play: gear }, { every: [5, 9], play: beepBoop }, { every: [12, 18], play: motor }] },
  // 7 · El estudio de animación: lápices, proyector y claqueta.
  7: { drone: 146.8, detune: 0, chord: [1, 1.26, 1.5, 2], air: { freq: 500, vol: 0.01, lfo: 0.05, type: 'lowpass' }, events: [{ every: [4, 8], play: scribble }, { every: [10, 16], play: projector }, { every: [9, 14], play: musicBox }] },
};

const AMBIENCES: Record<SceneSet, Record<number, AmbienceDef>> = { terror: TERROR_AMBIENCES, clasica: CLASICA_AMBIENCES, dibujos: DIBUJOS_AMBIENCES };

/** Ambiente continuo según la estancia: su versión (juego de escenarios) y su nivel. */
export function setAmbience(level: Phase) {
  const s = getProfile().settings;
  stopSound();
  currentPhase = level.index;
  currentSet = level.set;
  const phase = level.index;
  if (!s.sound && !s.music) return;
  const c = ac();
  if (!c || !master) return;
  const def = AMBIENCES[level.set][Math.max(1, Math.min(7, level.scene))]!;
  const gain = c.createGain();
  gain.gain.value = 0.0001;
  gain.connect(out('ambience'));
  const nodes: AudioNode[] = [];

  // Dron: dos osciladores casi iguales (batido) y un armónico; o un acorde suave
  const voices: Array<readonly [number, OscillatorType, number]> = def.chord
    ? def.chord.map((m, i) => [def.drone * m, i ? 'sine' : 'triangle', 0.03 / (1 + i * 0.4)] as const)
    : [
        [def.drone, 'sine', 0.12],
        [def.drone + def.detune, 'sine', 0.1],
        [def.drone * 1.5, 'triangle', 0.02 + phase * 0.006],
      ];
  for (const [freq, type, vol] of voices) {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = c.createGain();
    g.gain.value = vol;
    o.connect(g).connect(gain);
    o.start();
    nodes.push(o);
  }
  if (def.hum) {
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = def.hum;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = def.hum * 3;
    const g = c.createGain();
    g.gain.value = 0.012;
    o.connect(f).connect(g).connect(gain);
    o.start();
    nodes.push(o);
  }
  // Aire / viento
  const n = c.createBufferSource();
  n.buffer = noiseBuffer(c, 4);
  n.loop = true;
  const f = c.createBiquadFilter();
  f.type = def.air.type;
  f.frequency.value = def.air.freq;
  f.Q.value = def.air.type === 'bandpass' ? 0.8 : 0.7;
  const lfo = c.createOscillator();
  lfo.frequency.value = def.air.lfo;
  const lfoGain = c.createGain();
  lfoGain.gain.value = def.air.freq * 0.45;
  lfo.connect(lfoGain).connect(f.frequency);
  const ng = c.createGain();
  // En clásica y dibujos el «aire» es solo un fondo: alto, suena a estática
  ng.gain.value = level.set === 'terror' ? def.air.vol : def.air.vol * 0.2;
  n.connect(f).connect(ng).connect(gain);
  n.start();
  lfo.start();
  nodes.push(n, lfo);

  // Sucesos puntuales
  const timers: number[] = [];
  if (s.sound) {
    for (const ev of def.events) {
      const schedule = () => {
        timers.push(
          window.setTimeout(() => {
            if (ambience?.gain === gain) {
              ev.play();
              schedule();
            }
          }, rnd(ev.every[0], ev.every[1]) * 1000),
        );
      };
      schedule();
    }
  }

  gain.gain.exponentialRampToValueAtTime(s.sound ? 0.6 : 0.3, c.currentTime + 2);
  ambience = {
    nodes,
    gain,
    stop: () => {
      timers.forEach((t) => clearTimeout(t));
      const t = c.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(gain.gain.value, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
      nodes.forEach((nd) => (nd as OscillatorNode).stop?.(t + 0.9));
      setTimeout(() => gain.disconnect(), 1000);
    },
  };
  if (s.music) startMusic();
}

function stopSound() {
  ambience?.stop();
  ambience = null;
  stopMusic();
  setThinking(false);
}

/** Fin de la partida: se calla el ambiente y los efectos vuelven a la versión elegida. */
export function stopAmbience() {
  stopSound();
  currentSet = null;
}

export function setDanger(on: boolean) {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
  if (on && getProfile().settings.sound) {
    sfx('heartbeat');
    heartbeatTimer = window.setInterval(() => sfx('heartbeat'), soundSet() === 'terror' ? 700 : 500);
  }
}

// Música opcional. Terror: caja de música en escala menor, cada vez más
// disonante. Clásica: «música de pensar» de concurso (bajo y campana).
// Dibujos: xilófono saltarín con bajo de «chunda-chunda».
const SCALE = [0, 2, 3, 7, 8, 12, 14, 15];
const MAJOR_PENTA = [0, 2, 4, 7, 9, 12];
function startMusic() {
  stopMusic();
  const set = soundSet();
  let beat = 0;
  const M: Bus = 'music';
  const play = () => {
    if (!getProfile().settings.music) return;
    if (set === 'clasica') {
      const bass = [130.8, 98, 110, 98][Math.floor(beat / 4) % 4]!;
      tone(beat % 2 ? bass * 1.5 : bass, 0.25, 'triangle', 0.05, 0, undefined, M);
      if (beat % 2 === 0) tone(523.25 * Math.pow(2, pick(MAJOR_PENTA) / 12), 0.5, 'sine', 0.025, 0, undefined, M);
    } else if (set === 'dibujos') {
      const root = [174.6, 130.8, 146.8, 130.8][Math.floor(beat / 8) % 4]!;
      tone(beat % 2 ? root * 1.5 : root, 0.15, 'triangle', 0.05, 0, undefined, M);
      if (Math.random() < 0.7) xylo(698.5 * Math.pow(2, pick(MAJOR_PENTA) / 12), 0.03, 0.05, M);
    } else {
      const root = 523.25 / Math.pow(2, currentPhase / 24);
      const step = SCALE[Math.floor(Math.random() * SCALE.length)]!;
      const detune = currentPhase >= 5 ? (Math.random() - 0.5) * 0.04 : 0;
      tone(root * Math.pow(2, step / 12) * (1 + detune), 1.4, 'sine', 0.035, 0, undefined, M);
      tone(root * 2 * Math.pow(2, step / 12), 0.6, 'triangle', 0.012, 0, undefined, M);
    }
    beat++;
  };
  play();
  const ms = set === 'clasica' ? 480 : set === 'dibujos' ? 360 : 900 + Math.random() * 600;
  musicTimer = window.setInterval(play, ms);
}
function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
}

// Música de espera mientras se escribe la respuesta (clásica y dibujos;
// el terror se queda con su silencio). Va por el canal de ambiente y no
// suena si ya está activada la música general de la versión.
let thinkTimer: number | null = null;
export function setThinking(on: boolean) {
  if (thinkTimer) clearInterval(thinkTimer);
  thinkTimer = null;
  const s = getProfile().settings;
  const set = soundSet();
  if (!on || set === 'terror' || !s.sound || s.music) return;
  const A: Bus = 'ambience';
  let beat = 0;
  const play = () => {
    if (set === 'clasica') {
      // Concurso: bajo pizzicato que camina, tic-tac de reloj y campanita
      const prog = [130.8, 110, 87.3, 98]; // Do · La m · Fa · Sol
      const root = prog[Math.floor(beat / 8) % 4]!;
      const walk = [1, 1.5, 2, 1.5][beat % 4]!;
      if (beat % 2 === 0) tone(root * walk, 0.22, 'triangle', 0.06, 0, undefined, A);
      noiseBurst(0.025, beat % 2 ? 0.02 : 0.035, beat % 2 ? 5200 : 3800, 0, 6, 'bandpass', undefined, A);
      if (beat % 8 === 6) tone(root * 4 * (beat % 16 === 6 ? 1.26 : 1.5), 0.7, 'sine', 0.03, 0, undefined, A);
    } else {
      // Dibujos: marcha de puntillas, bajo «oom-pah» y xilófono pícaro
      const roots = [174.6, 130.8, 146.8, 130.8];
      const root = roots[Math.floor(beat / 8) % 4]!;
      if (beat % 2 === 0) tone(beat % 4 ? root * 1.5 : root, 0.12, 'square', 0.025, 0, undefined, A);
      const tiptoe = [0, null, 2, null, 4, 7, null, 4][beat % 8];
      if (tiptoe !== null && tiptoe !== undefined) xylo(349.2 * 2 * Math.pow(2, tiptoe / 12), 0.035, 0, A);
      if (beat % 16 === 15) tone(880, 0.12, 'sine', 0.02, 0, 1320, A);
    }
    beat++;
  };
  play();
  thinkTimer = window.setInterval(play, set === 'clasica' ? 300 : 240);
}

export function unlockAudio() {
  ac();
}
