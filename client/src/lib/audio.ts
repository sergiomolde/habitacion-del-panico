import { getProfile } from './profile';

// ─────────────────────────────────────────────────────────────
// Motor de sonido 100 % sintetizado (Web Audio): sin ficheros, sin
// licencias. Ambiente propio para cada estancia, latido de corazón con
// poco tiempo, efectos y una caja de música opcional.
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

export type Sfx = 'click' | 'submit' | 'tick' | 'stamp' | 'good' | 'great' | 'bad' | 'door' | 'phone' | 'achievement' | 'whoosh' | 'static' | 'heartbeat';

export function sfx(name: Sfx) {
  if (!getProfile().settings.sound) return;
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
  events: Array<{ every: [number, number]; play: () => void }>;
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]!;
const A: Bus = 'ambience';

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

const AMBIENCES: Record<number, AmbienceDef> = {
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

/** Ambiente continuo según la estancia (1–7). */
export function setAmbience(phase: number) {
  currentPhase = phase;
  const s = getProfile().settings;
  if (!s.sound && !s.music) return stopAmbience();
  const c = ac();
  if (!c || !master) return;
  stopAmbience();
  const def = AMBIENCES[Math.max(1, Math.min(7, phase))]!;
  const gain = c.createGain();
  gain.gain.value = 0.0001;
  gain.connect(out('ambience'));
  const nodes: AudioNode[] = [];

  // Dron: dos osciladores casi iguales (batido) y un armónico
  for (const [freq, type, vol] of [
    [def.drone, 'sine', 0.12],
    [def.drone + def.detune, 'sine', 0.1],
    [def.drone * 1.5, 'triangle', 0.02 + phase * 0.006],
  ] as const) {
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
  ng.gain.value = def.air.vol;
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

export function stopAmbience() {
  ambience?.stop();
  ambience = null;
  stopMusic();
}

export function setDanger(on: boolean) {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
  if (on && getProfile().settings.sound) {
    sfx('heartbeat');
    heartbeatTimer = window.setInterval(() => sfx('heartbeat'), 700);
  }
}

// Caja de música: notas sueltas de una escala menor, cada vez más disonantes.
const SCALE = [0, 2, 3, 7, 8, 12, 14, 15];
function startMusic() {
  stopMusic();
  const play = () => {
    if (!getProfile().settings.music) return;
    const root = 523.25 / Math.pow(2, currentPhase / 24);
    const step = SCALE[Math.floor(Math.random() * SCALE.length)]!;
    const detune = currentPhase >= 5 ? (Math.random() - 0.5) * 0.04 : 0;
    tone(root * Math.pow(2, step / 12) * (1 + detune), 1.4, 'sine', 0.035, 0, undefined, 'music');
    tone(root * 2 * Math.pow(2, step / 12), 0.6, 'triangle', 0.012, 0, undefined, 'music');
  };
  play();
  musicTimer = window.setInterval(play, 900 + Math.random() * 600);
}
function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
}

export function unlockAudio() {
  ac();
}
