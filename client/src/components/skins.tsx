import type { ReactNode } from 'react';
import type { CharacterId } from '@hdp/shared';

// ─────────────────────────────────────────────────────────────
// Aspectos de los personajes (ilustraciones originales en SVG).
// Cada aspecto puede:
//   · cambiar colores de piel/ropa,
//   · ocultar capas del aspecto principal (pelo, ropa…),
//   · dibujar sus propias capas:
//       under → detrás de todo (colas)
//       back  → detrás de la cabeza (capuchas)
//       body  → sobre el torso
//       front → sobre la cara (gorros, orejas, maquillaje)
//       over  → delante de todo (objetos en la mano)
// Coordenadas: la cabeza está centrada en (0,0) dentro de su grupo
// (ojos en y≈4, boca en y≈24, coronilla en y≈-52); el cuerpo usa las
// coordenadas globales (hombros en y≈160, pies en y≈262).
// ─────────────────────────────────────────────────────────────

export const INK = '#16110f';
export const SW = 3.2;

export type SkinLayer = 'under' | 'back' | 'body' | 'front' | 'over';
export type Pose = 'down' | 'up' | 'hold' | 'chin' | 'cover';

export interface SkinArt {
  /** Color de acento del aspecto (tarjeta para compartir, Camerino). */
  accent?: string;
  /** Colores de piel (p. ej. maquillaje de mimo). */
  look?: { skin?: string; skinShade?: string };
  /** Colores de la ropa (torso y mangas). */
  body?: { shirt?: string; shirtShade?: string };
  /** Color de las manos (guantes). */
  hands?: string;
  /** Capas del aspecto principal que se ocultan. */
  hide?: Array<'back' | 'front' | 'body'>;
  /** Oculta el objeto característico (consola, biberón). */
  hideProp?: boolean;
  draw?: (layer: SkinLayer, pose: Pose) => ReactNode;
}

// ── Piezas compartidas ───────────────────────────────────────
export function SergioGlasses() {
  return (
    <g>
      <g fill="rgba(200,230,240,0.18)" stroke={INK} strokeWidth={3.4}>
        <rect x={-31} y={-7} width={26} height={20} rx={4} />
        <rect x={5} y={-7} width={26} height={20} rx={4} />
      </g>
      <path d="M -5 1 Q 0 -3 5 1" stroke={INK} strokeWidth={3} fill="none" />
      <path d="M -31 0 L -44 -4 M 31 0 L 44 -4" stroke={INK} strokeWidth={3} />
      <path d="M -26 -3 L -20 -3 M 10 -3 L 16 -3" stroke="#fff" strokeWidth={2} opacity={0.7} strokeLinecap="round" />
    </g>
  );
}

function EricBeard() {
  return (
    <path
      d="M -38 16 C -34 42 -18 52 0 52 C 18 52 34 42 38 16 C 28 36 16 40 0 40 C -16 40 -28 36 -38 16 Z"
      fill="#9b958e"
      opacity={0.55}
    />
  );
}

/** Capucha de disfraz: borde que tapa el pelo y deja la cara al aire. */
function HoodRim({ color, shade }: { color: string; shade: string }) {
  return (
    <g>
      <path
        d="M -54 30 C -60 -40 -30 -66 0 -66 C 30 -66 60 -40 54 30 L 44 26 C 46 -14 30 -40 0 -40 C -30 -40 -46 -14 -44 26 Z"
        fill={color}
        stroke={INK}
        strokeWidth={SW}
        strokeLinejoin="round"
      />
      <path d="M -40 -20 C -30 -36 -14 -40 0 -40" stroke={shade} strokeWidth={4} fill="none" opacity={0.6} />
    </g>
  );
}

function HoodBack({ color }: { color: string }) {
  return <ellipse cx={0} cy={0} rx={58} ry={62} fill={color} stroke={INK} strokeWidth={SW} />;
}

function Whiskers({ color = INK }: { color?: string }) {
  return (
    <g stroke={color} strokeWidth={1.6} strokeLinecap="round" opacity={0.8}>
      <path d="M -24 18 L -44 14 M -24 22 L -44 24 M 24 18 L 44 14 M 24 22 L 44 24" />
    </g>
  );
}

/** Mano derecha según la postura (para colocar objetos). */
function rightHand(pose: Pose, shoulder: number): [number, number] {
  switch (pose) {
    case 'up':
      return [shoulder + 20, 102];
    case 'hold':
      return [16, 214];
    case 'chin':
      return [12, 148];
    case 'cover':
      return [22, 136];
    default:
      return [shoulder, 238];
  }
}

// ── ROBERTO ──────────────────────────────────────────────────
const robertoGamer: SkinArt = {
  accent: '#58e1ff',
  body: { shirt: '#30244a', shirtShade: '#211833' },
  hide: ['body'],
  draw(layer) {
    if (layer === 'body')
      return (
        <g>
          {/* capucha caída y cordones */}
          <path d="M -40 158 Q 0 188 40 158 Q 32 148 0 150 Q -32 148 -40 158 Z" fill="#3a2c58" stroke={INK} strokeWidth={2.6} />
          <path d="M -10 172 L -12 204 M 10 172 L 12 204" stroke="#58e1ff" strokeWidth={2.4} strokeLinecap="round" />
          {/* franja RGB */}
          <path d="M -60 214 L 60 214" stroke="#ff3d9a" strokeWidth={3} />
          <path d="M -60 220 L 60 220" stroke="#58e1ff" strokeWidth={3} />
          <path d="M -60 226 L 60 226" stroke="#7dff7a" strokeWidth={3} />
          <text x={-17} y={252} fontFamily="monospace" fontWeight={700} fontSize={20} fill="#ece6d9">GG</text>
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* ojeras de «una partida más» */}
          <path d="M -26 14 Q -17 19 -8 14 M 8 14 Q 17 19 26 14" stroke="#6b4a7a" strokeWidth={2.4} fill="none" opacity={0.7} />
          {/* diadema y auriculares */}
          <path d="M -52 -2 C -56 -60 56 -60 52 -2" stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
          <path d="M -52 -2 C -56 -60 56 -60 52 -2" stroke="#2a2a33" strokeWidth={5} fill="none" strokeLinecap="round" />
          {[-1, 1].map((s) => (
            <g key={s}>
              <rect x={s === -1 ? -62 : 46} y={-12} width={16} height={30} rx={7} fill="#2a2a33" stroke={INK} strokeWidth={SW} />
              <rect x={s === -1 ? -59 : 49} y={-6} width={10} height={18} rx={4} fill="#58e1ff" opacity={0.85} />
            </g>
          ))}
          {/* micrófono */}
          <path d="M -54 12 Q -50 34 -24 32" stroke={INK} strokeWidth={3.4} fill="none" strokeLinecap="round" />
          <circle cx={-22} cy={32} r={4.5} fill="#ff3d9a" stroke={INK} strokeWidth={2} />
        </g>
      );
    return null;
  },
};

const robertoFutbolista: SkinArt = {
  accent: '#3f9a57',
  body: { shirt: '#1f4d2b', shirtShade: '#163a20' },
  hide: ['body'],
  draw(layer) {
    if (layer === 'body')
      return (
        <g>
          {/* cuello de pico y rayas */}
          <path d="M -22 156 L 0 176 L 22 156" fill="#f1ede4" stroke={INK} strokeWidth={2.6} />
          <g stroke="#e9e4d6" strokeWidth={6} opacity={0.9}>
            <path d="M -40 178 L -40 258 M 40 178 L 40 258" />
          </g>
          <text x={-17} y={226} fontFamily="Anton, Impact, sans-serif" fontSize={34} fill="#f1ede4" stroke={INK} strokeWidth={1.2}>13</text>
          {/* manchas de sangre y barro */}
          <path d="M 22 192 q 8 -6 12 2 q 6 2 0 8 q -2 8 -8 2 q -8 0 -4 -12 Z" fill="#8e1b1b" />
          <path d="M -50 240 q 10 -8 18 0 q -4 10 -18 0 Z" fill="#5a4630" opacity={0.8} />
          {/* bajo roto */}
          <path d="M -60 262 L -48 252 L -38 262 L -24 250 L -10 262 L 6 252 L 20 262 L 34 250 L 46 262 L 58 252" fill="none" stroke={INK} strokeWidth={2.4} />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* pintura bajo los ojos */}
          <path d="M -26 15 L -9 15 M 9 15 L 26 15" stroke={INK} strokeWidth={4} strokeLinecap="round" />
          {/* brecha cosida en la frente */}
          <path d="M -20 -26 L 14 -32" stroke="#8e1b1b" strokeWidth={2.4} strokeLinecap="round" />
          <path d="M -14 -31 L -12 -23 M -4 -32 L -2 -25 M 6 -34 L 8 -27" stroke={INK} strokeWidth={1.6} />
          <path d="M 12 -31 Q 14 -24 12 -20" stroke="#8e1b1b" strokeWidth={2} fill="none" />
        </g>
      );
    if (layer === 'over')
      return (
        <g transform="translate(-70 244)">
          {/* balón con «cara» */}
          <circle r={17} fill="#efeadf" stroke={INK} strokeWidth={SW} />
          <path d="M 0 -6 L 6 -2 L 4 5 L -4 5 L -6 -2 Z" fill={INK} />
          <path d="M 0 -6 L 0 -17 M 6 -2 L 16 -6 M 4 5 L 10 14 M -4 5 L -10 14 M -6 -2 L -16 -6" stroke={INK} strokeWidth={1.6} />
          <circle cx={-7} cy={-9} r={2.2} fill="#c8312f" />
          <circle cx={7} cy={-9} r={2.2} fill="#c8312f" />
          <path d="M 10 8 L 16 2" stroke="#8e1b1b" strokeWidth={1.6} />
        </g>
      );
    return null;
  },
};

// ── NATALIA ──────────────────────────────────────────────────
const NEB = '#7f8c9b';
const NEB_DARK = '#5f6b79';
const NEB_TIP = '#c3ccd5';

const nataliaNebelung: SkinArt = {
  accent: '#9fb0c2',
  body: { shirt: NEB, shirtShade: NEB_DARK },
  hide: ['back', 'front', 'body'],
  draw(layer) {
    if (layer === 'under')
      return (
        <g>
          {/* cola larga y peluda */}
          <path d="M 36 240 C 80 236 96 190 74 150" stroke={INK} strokeWidth={24} fill="none" strokeLinecap="round" />
          <path d="M 36 240 C 80 236 96 190 74 150" stroke={NEB} strokeWidth={17} fill="none" strokeLinecap="round" />
          <path d="M 70 168 C 82 190 80 214 62 232" stroke={NEB_TIP} strokeWidth={3} fill="none" opacity={0.7} />
        </g>
      );
    if (layer === 'back') return <HoodBack color={NEB} />;
    if (layer === 'body')
      return (
        <g>
          {/* pechera plateada y mechones */}
          <path d="M -24 160 Q 0 150 24 160 Q 30 210 0 236 Q -30 210 -24 160 Z" fill={NEB_TIP} stroke={INK} strokeWidth={2.4} />
          <path d="M -12 190 l 4 8 l 4 -8 M 4 206 l 4 8 l 4 -8 M -6 218 l 4 8 l 4 -8" stroke="#9aa6b2" strokeWidth={2} fill="none" />
          <path d="M -56 250 l 6 -10 l 6 10 l 6 -10 l 6 10 M 26 250 l 6 -10 l 6 10 l 6 -10 l 6 10" stroke={NEB_DARK} strokeWidth={2} fill="none" />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* orejas puntiagudas con mechones */}
          {[-1, 1].map((s) => (
            <g key={s} transform={`scale(${s} 1)`}>
              <path d="M -14 -60 L -46 -98 L -50 -46 Z" fill={NEB} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
              <path d="M -22 -60 L -42 -86 L -44 -54 Z" fill="#e7b7c2" />
              <path d="M -40 -70 l -6 -6 M -36 -64 l -8 -4" stroke={NEB_TIP} strokeWidth={2} strokeLinecap="round" />
            </g>
          ))}
          <HoodRim color={NEB} shade={NEB_TIP} />
          {/* dos rizos que se escapan */}
          <circle cx={-18} cy={-36} r={7} fill="#4a2d1f" stroke={INK} strokeWidth={2} />
          <circle cx={14} cy={-37} r={6} fill="#4a2d1f" stroke={INK} strokeWidth={2} />
          {/* nariz y bigotes pintados */}
          <path d="M -4 11 L 4 11 L 0 16 Z" fill="#c97f93" stroke={INK} strokeWidth={1.4} />
          <Whiskers color="#3b3f46" />
        </g>
      );
    return null;
  },
};

const nataliaVigilante: SkinArt = {
  accent: '#c9b37a',
  body: { shirt: '#22272e', shirtShade: '#171b20' },
  hide: ['body'],
  hideProp: true,
  draw(layer, pose) {
    if (layer === 'body')
      return (
        <g>
          <path d="M -20 156 L 0 174 L 20 156" fill="#2e343c" stroke={INK} strokeWidth={2.6} />
          {/* parche y placa */}
          <rect x={-42} y={182} width={34} height={12} rx={2} fill="#d9c9a3" stroke={INK} strokeWidth={1.6} />
          <text x={-40} y={191} fontFamily="monospace" fontSize={7.5} fontWeight={700} fill={INK}>SEGURIDAD</text>
          <path d="M 26 182 l 6 4 l 6 -4 l 0 10 l -6 6 l -6 -6 Z" fill="#b9b1a0" stroke={INK} strokeWidth={1.6} />
          {/* cinturón con emisora */}
          <rect x={-44} y={240} width={88} height={8} fill="#111" stroke={INK} strokeWidth={1.6} />
          <rect x={22} y={230} width={10} height={18} rx={2} fill="#333" stroke={INK} strokeWidth={1.6} />
          <circle cx={27} cy={235} r={1.6} fill="#c8312f" />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* ojeras de turno de noche y arañazo */}
          <path d="M -26 14 Q -17 20 -8 14 M 8 14 Q 17 20 26 14" stroke="#4b3b52" strokeWidth={2.6} fill="none" opacity={0.75} />
          <path d="M 24 28 L 34 20 M 26 32 L 36 24" stroke="#a2453c" strokeWidth={1.6} strokeLinecap="round" />
          {/* gorra de vigilante */}
          <path d="M -46 -22 C -46 -60 46 -60 46 -22 Z" fill="#1d2228" stroke={INK} strokeWidth={SW} />
          <path d="M -48 -22 L 48 -22 Q 40 -8 0 -10 Q -40 -8 -48 -22 Z" fill="#101317" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <path d="M -8 -48 l 8 -4 l 8 4 l 0 10 l -8 6 l -8 -6 Z" fill="#c9b37a" stroke={INK} strokeWidth={1.6} />
        </g>
      );
    if (layer === 'over') {
      // Linterna con haz parpadeante
      // El haz nunca apunta a la cara: hacia el suelo o hacia arriba con el brazo en alto.
      const [x, y] = pose === 'hold' ? [8, 214] : pose === 'up' ? [-58, 96] : pose === 'cover' ? [-14, 150] : [-44, 238];
      const rot = pose === 'up' ? -110 : pose === 'hold' ? 25 : pose === 'cover' ? 160 : 150;
      return (
        <g transform={`translate(${x} ${y}) rotate(${rot})`}>
          <path className="skin-beam" d="M 18 -5 L 130 -38 L 130 38 L 18 5 Z" fill="#fff2b0" opacity={0.22} />
          <rect x={-18} y={-6} width={30} height={12} rx={3} fill="#2a2a2a" stroke={INK} strokeWidth={2} />
          <rect x={10} y={-9} width={10} height={18} rx={2} fill="#3a3a3a" stroke={INK} strokeWidth={2} />
          <rect x={18} y={-6} width={3} height={12} fill="#fff2b0" />
        </g>
      );
    }
    return null;
  },
};

// ── SERGIO ───────────────────────────────────────────────────
const FAWN = '#c98b4e';
const FAWN_DARK = '#a26b37';

const sergioPodenco: SkinArt = {
  accent: FAWN,
  body: { shirt: FAWN, shirtShade: FAWN_DARK },
  hide: ['front', 'body'],
  draw(layer) {
    if (layer === 'under')
      return <path d="M 40 236 C 70 236 76 214 64 204 C 58 214 50 222 38 224" fill={FAWN} stroke={INK} strokeWidth={SW} />;
    if (layer === 'back') return <HoodBack color={FAWN} />;
    if (layer === 'body')
      return (
        <g>
          {/* pechera blanca y collar */}
          <path d="M -22 160 Q 0 152 22 160 Q 26 206 0 226 Q -26 206 -22 160 Z" fill="#f1e8d8" stroke={INK} strokeWidth={2.4} />
          <path d="M -30 162 Q 0 178 30 162" stroke="#b3261e" strokeWidth={7} fill="none" />
          <path d="M -30 162 Q 0 178 30 162" stroke={INK} strokeWidth={1.2} fill="none" />
          <circle cx={0} cy={180} r={6} fill="#e0c25a" stroke={INK} strokeWidth={1.6} />
          {/* bolsillo con el logo de siempre */}
          <text x={14} y={204} fontFamily="monospace" fontSize={11} fill="#6b4422" fontWeight={700}>{'</>'}</text>
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* orejas enormes y tiesas (herencia de podenco y chihuahua) */}
          {[-1, 1].map((s) => (
            <g key={s} transform={`scale(${s} 1) rotate(-8)`}>
              <path d="M -10 -56 C -30 -80 -56 -112 -66 -110 C -70 -84 -62 -54 -46 -34 Z" fill={FAWN} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
              <path d="M -20 -56 C -34 -74 -52 -96 -60 -98 C -62 -80 -56 -58 -44 -44 Z" fill="#e8b9a0" />
            </g>
          ))}
          <HoodRim color={FAWN} shade="#e2b17d" />
          {/* mancha blanca en la frente del disfraz */}
          <path d="M -8 -40 Q 0 -60 8 -40 Z" fill="#f1e8d8" stroke={INK} strokeWidth={1.6} />
          <SergioGlasses />
          {/* nariz pintada y pecas de bigote */}
          <ellipse cx={0} cy={13} rx={5} ry={3.6} fill={INK} />
          <g fill="#5a3b22">
            <circle cx={-14} cy={22} r={1.4} />
            <circle cx={-18} cy={18} r={1.4} />
            <circle cx={14} cy={22} r={1.4} />
            <circle cx={18} cy={18} r={1.4} />
          </g>
        </g>
      );
    return null;
  },
};

const sergioGnomo: SkinArt = {
  accent: '#c8312f',
  body: { shirt: '#3e5a3a', shirtShade: '#2c4229' },
  hide: ['front', 'body'],
  draw(layer, pose) {
    if (layer === 'body')
      return (
        <g>
          <path d="M -44 236 L 44 236 L 44 246 L -44 246 Z" fill="#4a3222" stroke={INK} strokeWidth={2} />
          <rect x={-8} y={233} width={16} height={16} rx={2} fill="#9c8f6a" stroke={INK} strokeWidth={2} />
          <rect x={-4} y={237} width={8} height={8} fill="#3e5a3a" />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* barba larga, con manchas sospechosas */}
          <path
            d="M -42 6 C -46 44 -26 88 0 96 C 26 88 46 44 42 6 C 36 28 24 36 14 36 Q 0 46 -14 36 C -24 36 -36 28 -42 6 Z"
            fill="#ece8e0"
            stroke={INK}
            strokeWidth={SW}
            strokeLinejoin="round"
          />
          <path d="M -20 52 q 4 10 0 20 M 0 58 q 4 12 0 24 M 20 52 q 4 10 0 20" stroke="#c9c3b6" strokeWidth={2} fill="none" />
          <path d="M -6 84 q 6 -6 12 0 q 0 8 -6 10 q -6 -2 -6 -10 Z" fill="#8e1b1b" opacity={0.85} />
          {/* bigote */}
          <path d="M -26 22 Q -12 14 0 22 Q 12 14 26 22 Q 14 28 0 26 Q -14 28 -26 22 Z" fill="#f4f1ea" stroke={INK} strokeWidth={2} />
          <SergioGlasses />
          {/* gorro puntiagudo y raído */}
          <path d="M -50 -10 C -48 -50 -20 -72 4 -86 C 22 -98 34 -110 54 -102 C 34 -92 30 -70 50 -10 Z" fill="#a81f1f" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <path d="M -52 -12 Q 0 -26 52 -12 Q 50 -2 0 -10 Q -50 -2 -52 -12 Z" fill="#7e1414" stroke={INK} strokeWidth={2.4} />
          <path d="M 10 -60 l 10 -4 l -2 10 Z" fill="#5c0f0f" stroke={INK} strokeWidth={1.4} />
          <path d="M -20 -40 l 6 6 M -14 -40 l -6 6" stroke="#e0c25a" strokeWidth={2} />
        </g>
      );
    if (layer === 'over') {
      const [x, y] = rightHand(pose, 50);
      return (
        <g transform={`translate(${x + 4} ${y - 4}) rotate(${pose === 'up' ? 20 : -20})`}>
          {/* hacha diminuta y oxidada */}
          <rect x={-2.5} y={-30} width={5} height={36} rx={2} fill="#6b4a2e" stroke={INK} strokeWidth={1.8} />
          <path d="M 2 -30 C 16 -34 20 -24 16 -14 C 10 -18 6 -18 2 -18 Z" fill="#8b8f94" stroke={INK} strokeWidth={1.8} />
          <path d="M 14 -26 q 3 4 0 8" stroke="#8e1b1b" strokeWidth={1.8} fill="none" />
        </g>
      );
    }
    return null;
  },
};

// ── NYBU ─────────────────────────────────────────────────────
const SCARLET = '#7f1d1d';
const GOLD = '#c9a227';

const nybuGryffindor: SkinArt = {
  accent: GOLD,
  body: { shirt: '#1d1a1f', shirtShade: '#121013' },
  hide: ['body'],
  draw(layer, pose) {
    if (layer === 'body')
      return (
        <g>
          {/* camisa, corbata y solapas de la túnica */}
          <path d="M -18 156 L 0 196 L 18 156 Z" fill="#ece6d9" stroke={INK} strokeWidth={2} />
          <path d="M -5 170 L 5 170 L 7 214 L 0 222 L -7 214 Z" fill={SCARLET} stroke={INK} strokeWidth={1.8} />
          <path d="M -5 182 L 6 178 M -6 196 L 7 192 M -6 210 L 6 206" stroke={GOLD} strokeWidth={2.2} />
          <path d="M -20 156 L -6 230 L -34 262 M 20 156 L 6 230 L 34 262" fill="none" stroke="#2c2830" strokeWidth={3} />
          {/* bufanda a rayas */}
          <path d="M -30 156 Q 0 172 30 156 L 30 166 Q 0 182 -30 166 Z" fill={SCARLET} stroke={INK} strokeWidth={2.2} />
          <g>
            <rect x={-34} y={166} width={14} height={62} fill={SCARLET} stroke={INK} strokeWidth={2} />
            {[176, 192, 208].map((y) => (
              <rect key={y} x={-34} y={y} width={14} height={6} fill={GOLD} />
            ))}
            <path d="M -34 228 l 2 6 m 4 -6 l 1 6 m 4 -6 l 1 6 m 4 -6 l 1 6" stroke={GOLD} strokeWidth={1.6} />
          </g>
        </g>
      );
    if (layer === 'over') {
      const [x, y] = rightHand(pose, 44);
      return (
        <g transform={`translate(${x} ${y}) rotate(${pose === 'up' ? -10 : -35})`}>
          {/* varita con chispas */}
          <path d="M 0 0 L 0 -40" stroke="#5a3a22" strokeWidth={4} strokeLinecap="round" />
          <path d="M 0 0 L 0 -12" stroke="#3a2414" strokeWidth={5} strokeLinecap="round" />
          <g className="skin-sparks" fill="#ffe28a">
            <circle cx={0} cy={-46} r={2.6} />
            <circle cx={6} cy={-52} r={1.6} />
            <circle cx={-6} cy={-54} r={1.4} />
            <circle cx={3} cy={-60} r={1.2} />
          </g>
        </g>
      );
    }
    return null;
  },
};

const nybuMimo: SkinArt = {
  accent: '#f4f1ea',
  look: { skin: '#f4f1ea', skinShade: '#d8d2c6' },
  body: { shirt: '#f1ede4', shirtShade: '#d6d0c2' },
  hands: '#ffffff',
  hide: ['body'],
  draw(layer) {
    if (layer === 'body')
      return (
        <g>
          {/* rayas marineras y tirantes */}
          <g fill={INK}>
            {[176, 194, 212, 230, 248].map((y) => (
              <rect key={y} x={-42} y={y} width={84} height={7} />
            ))}
          </g>
          <path d="M -24 156 L -24 262 M 24 156 L 24 262" stroke="#16110f" strokeWidth={6} />
          <path d="M -24 156 L -24 262 M 24 156 L 24 262" stroke="#2c2c2c" strokeWidth={3} />
          {/* pañuelo rojo */}
          <path d="M -18 156 Q 0 166 18 156 L 8 176 L 0 168 L -8 176 Z" fill="#b3261e" stroke={INK} strokeWidth={2} />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* maquillaje: rombos sobre los ojos y lágrima negra */}
          <path d="M -17 -14 L -17 -4 M -17 12 L -17 20 M 17 -14 L 17 -4 M 17 12 L 17 20" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
          <path d="M 20 18 Q 24 26 20 30 Q 16 26 20 18 Z" fill={INK} />
          {/* sonrisa cosida que sigue más allá de la boca */}
          <path d="M -10 26 Q -22 24 -30 14 M 10 26 Q 22 24 30 14" stroke="#b3261e" strokeWidth={2} fill="none" strokeLinecap="round" />
          <path d="M -18 22 l -2 6 M -24 18 l -3 5 M 18 22 l 2 6 M 24 18 l 3 5" stroke={INK} strokeWidth={1.4} />
          {/* boina ladeada */}
          <path d="M -40 -34 C -40 -60 30 -66 46 -40 C 30 -34 -10 -28 -40 -34 Z" fill="#141214" stroke={INK} strokeWidth={SW} />
          <path d="M 6 -60 L 8 -68" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        </g>
      );
    return null;
  },
};

// ── ERIC ─────────────────────────────────────────────────────
const COCKER = '#1b1a1c';
const COCKER_SHINE = '#3a3840';

const ericCocker: SkinArt = {
  accent: '#6f8fb8',
  body: { shirt: COCKER, shirtShade: '#0f0e10' },
  hide: ['front', 'body'],
  draw(layer) {
    if (layer === 'under')
      return <path d="M 44 232 C 60 230 70 222 68 212" stroke={COCKER} strokeWidth={10} strokeLinecap="round" fill="none" />;
    if (layer === 'back') return <HoodBack color={COCKER} />;
    if (layer === 'body')
      return (
        <g>
          {/* rizos del pecho y collar azul */}
          <path d="M -16 194 q 4 -6 8 0 q 4 -6 8 0 q 4 -6 8 0 M -12 210 q 4 -6 8 0 q 4 -6 8 0" stroke={COCKER_SHINE} strokeWidth={2.2} fill="none" />
          <path d="M -32 162 Q 0 178 32 162" stroke="#2f6fb0" strokeWidth={7} fill="none" />
          <path d="M -32 162 Q 0 178 32 162" stroke={INK} strokeWidth={1.2} fill="none" />
          <circle cx={0} cy={180} r={6} fill="#d9d4ca" stroke={INK} strokeWidth={1.6} />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          <EricBeard />
          <HoodRim color={COCKER} shade={COCKER_SHINE} />
          {/* orejas largas y onduladas */}
          {[-1, 1].map((s) => (
            <g key={s} transform={`scale(${s} 1)`}>
              <path
                d="M -40 -30 C -66 -26 -70 6 -68 30 C -72 40 -64 48 -68 58 C -62 70 -50 70 -44 62 C -36 66 -30 56 -34 46 C -30 30 -34 -4 -40 -30 Z"
                fill={COCKER}
                stroke={INK}
                strokeWidth={SW}
                strokeLinejoin="round"
              />
              <path d="M -58 10 q 6 6 0 12 q 6 6 0 12 M -50 20 q 6 6 0 12" stroke={COCKER_SHINE} strokeWidth={2} fill="none" />
            </g>
          ))}
          {/* nariz y canas en las cejas */}
          <ellipse cx={0} cy={13} rx={5.4} ry={4} fill={INK} />
          <path d="M -10 -50 q 4 -4 8 0 M 4 -52 q 4 -4 8 0" stroke="#8d8780" strokeWidth={1.6} fill="none" />
        </g>
      );
    return null;
  },
};

const BANANA = '#e7c33a';
const BANANA_SHADE = '#c9a227';
const ROT = '#4a3418';

const ericBanano: SkinArt = {
  accent: BANANA,
  body: { shirt: BANANA, shirtShade: BANANA_SHADE },
  hide: ['front', 'body'],
  draw(layer) {
    if (layer === 'back')
      return (
        // traje de plátano que envuelve la cabeza, con el tallo arriba
        <g>
          <path
            d="M -60 40 C -66 -40 -40 -92 -6 -104 L -2 -116 L 10 -114 L 8 -102 C 40 -90 66 -40 60 40 Z"
            fill={BANANA}
            stroke={INK}
            strokeWidth={SW}
            strokeLinejoin="round"
          />
          <path d="M -2 -116 L 10 -114 L 8 -102 L -6 -104 Z" fill={ROT} stroke={INK} strokeWidth={2} />
        </g>
      );
    if (layer === 'body')
      return (
        <g>
          {/* pieles abiertas colgando de los hombros */}
          {[-1, 1].map((s) => (
            <path
              key={s}
              transform={`scale(${s} 1)`}
              d="M -20 156 C -50 160 -72 196 -70 232 C -60 224 -54 206 -40 196 C -40 214 -34 228 -26 238 C -22 214 -20 190 -10 168 Z"
              fill="#f2d65a"
              stroke={INK}
              strokeWidth={2.6}
              strokeLinejoin="round"
            />
          ))}
          {/* pulpa y manchas que «se mueven» */}
          <path d="M -14 166 Q 0 160 14 166 L 12 250 L -12 250 Z" fill="#f6ecc4" stroke={INK} strokeWidth={2} />
          <g className="skin-spots" fill={ROT}>
            <ellipse cx={-50} cy={226} rx={5} ry={3.6} />
            <ellipse cx={44} cy={212} rx={4} ry={3} />
            <ellipse cx={54} cy={244} rx={6} ry={4} />
            <ellipse cx={-34} cy={250} rx={3.6} ry={2.6} />
          </g>
          <path d="M 4 250 q 2 8 0 12" stroke={ROT} strokeWidth={2} />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          <EricBeard />
          {/* borde de la abertura de la cara */}
          <path
            d="M -58 40 C -64 -34 -36 -84 0 -84 C 36 -84 64 -34 58 40 L 46 34 C 48 -12 30 -42 0 -44 C -30 -42 -48 -12 -46 34 Z"
            fill={BANANA}
            stroke={INK}
            strokeWidth={SW}
            strokeLinejoin="round"
          />
          <path d="M -40 -40 C -28 -62 -10 -70 8 -70" stroke="#f6e08a" strokeWidth={4} fill="none" />
          <g className="skin-spots" fill={ROT}>
            <ellipse cx={-38} cy={-30} rx={5} ry={3.4} />
            <ellipse cx={30} cy={-56} rx={4} ry={3} />
            <ellipse cx={48} cy={4} rx={3.6} ry={5} />
            <ellipse cx={-52} cy={18} rx={3} ry={4} />
          </g>
          {/* gota que resbala */}
          <path d="M 40 24 Q 44 34 40 40 Q 36 34 40 24 Z" fill="#b5892a" stroke={INK} strokeWidth={1.2} />
        </g>
      );
    return null;
  },
};

// ═════════════════════════════════════════════════════════════
// Colección de cada versión: un aspecto de Terror, Clásica, Dibujos y
// Global para cada personaje (diseños originales).
// ═════════════════════════════════════════════════════════════

/** Puntos de remache / botones. */
function Dots({ pts, r = 2.4, fill = '#e0c25a' }: { pts: Array<[number, number]>; r?: number; fill?: string }) {
  return (
    <g fill={fill} stroke={INK} strokeWidth={1.4}>
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={r} />
      ))}
    </g>
  );
}

// ── TERROR ───────────────────────────────────────────────────
const ZOMBIE = '#9fb48a';

const robertoZombi: SkinArt = {
  accent: '#7fa35a',
  look: { skin: ZOMBIE, skinShade: '#7c9168' },
  draw(layer) {
    if (layer === 'body')
      return (
        <g>
          {/* uniforme roto: agujeros con piel verde y manchas */}
          <path d="M -54 222 l 8 -6 l 6 8 l 8 -4 l -2 12 l 6 8 l -12 2 l -6 8 l -6 -10 l -8 -2 Z" fill={ZOMBIE} stroke={INK} strokeWidth={2} />
          <path d="M 30 238 l 10 -4 l 4 8 l 8 2 l -6 8 l 2 8 l -10 -4 l -8 4 l 0 -10 Z" fill={ZOMBIE} stroke={INK} strokeWidth={2} />
          <path d="M 12 214 q 10 -4 12 6 q 2 10 -8 8 q -10 2 -4 -14 Z" fill="#5c1a14" opacity={0.85} />
          <path d="M -60 262 L -52 254 L -44 262 L -36 252 L -28 262" fill="none" stroke={INK} strokeWidth={2.4} />
          {/* placa colgando de un hilo */}
          <path d="M -32 186 Q -30 200 -34 212" stroke="#d8b24a" strokeWidth={1.4} fill="none" />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* ojeras moradas y puntos de sutura */}
          <path d="M -28 14 Q -17 22 -6 14 M 6 14 Q 17 22 28 14" stroke="#5d4a6e" strokeWidth={3} fill="none" opacity={0.75} />
          <path d="M -40 20 Q -24 40 -10 36" stroke="#4b3a2e" strokeWidth={2} fill="none" />
          <path d="M -34 24 l 4 6 M -28 30 l 3 6 M -20 34 l 2 6" stroke={INK} strokeWidth={1.4} />
          {/* cerebro asomando por la coronilla */}
          <path d="M 4 -50 C 6 -64 30 -66 38 -50 C 34 -46 10 -44 4 -50 Z" fill="#e29aa6" stroke={INK} strokeWidth={2.4} />
          <path d="M 12 -54 q 4 -6 8 0 q 4 -6 8 0" stroke="#b56473" strokeWidth={1.6} fill="none" />
          {/* mosca que da vueltas */}
          <g className="skin-fly">
            <circle cx={50} cy={-40} r={2.4} fill={INK} />
            <path d="M 48 -43 l -3 -3 M 52 -43 l 3 -3" stroke="#9fb0c2" strokeWidth={1.4} />
          </g>
        </g>
      );
    return null;
  },
};

const nataliaMaldita: SkinArt = {
  accent: '#ff3d9a',
  body: { shirt: '#1d1a26', shirtShade: '#131019' },
  hideProp: true,
  draw(layer, pose) {
    if (layer === 'body')
      return (
        <g>
          <text x={-28} y={206} fontFamily="monospace" fontWeight={700} fontSize={13} fill="#ff3d9a">GAME</text>
          <text x={-28} y={222} fontFamily="monospace" fontWeight={700} fontSize={13} fill="#58e1ff">OVER?</text>
          {/* píxeles que se desprenden */}
          <g fill="#58e1ff" className="skin-glitch">
            <rect x={30} y={240} width={6} height={6} />
            <rect x={40} y={232} width={4} height={4} />
            <rect x={-44} y={248} width={5} height={5} fill="#ff3d9a" />
          </g>
        </g>
      );
    if (layer === 'front')
      return (
        <g className="skin-glitch">
          {/* franjas de imagen corrupta cruzando la cara */}
          <rect x={-50} y={-6} width={46} height={5} fill="#ff3d9a" opacity={0.55} />
          <rect x={6} y={18} width={52} height={4} fill="#58e1ff" opacity={0.6} />
          <rect x={-56} y={34} width={30} height={3} fill="#7dff7a" opacity={0.5} />
          <g fill="#58e1ff">
            <rect x={-60} y={-46} width={7} height={7} />
            <rect x={52} y={-30} width={6} height={6} fill="#ff3d9a" />
            <rect x={56} y={-50} width={4} height={4} />
          </g>
        </g>
      );
    if (layer === 'over') {
      const [x, y] = pose === 'hold' ? [0, 210] : pose === 'up' ? [-58, 96] : [-48, 236];
      return (
        <g transform={`translate(${x} ${y}) rotate(${pose === 'up' ? -14 : 0})`}>
          {/* cartucho sin nombre */}
          <path d="M -16 -20 L 16 -20 L 16 18 L -16 18 Z" fill="#6c6a72" stroke={INK} strokeWidth={2.4} />
          <path d="M -12 20 L 12 20" stroke="#c9a227" strokeWidth={3} />
          <rect x={-11} y={-14} width={22} height={18} fill="#efe4c8" stroke={INK} strokeWidth={1.4} />
          <text x={-9} y={-6} fontFamily="monospace" fontWeight={700} fontSize={5.6} fill="#a3171c">NO</text>
          <text x={-9} y={1} fontFamily="monospace" fontWeight={700} fontSize={5.6} fill="#a3171c">JUEGUES</text>
        </g>
      );
    }
    return null;
  },
};

const sergioVampiro: SkinArt = {
  accent: '#a3171c',
  look: { skin: '#dcd6dc', skinShade: '#b7adb9' },
  body: { shirt: '#1c161b', shirtShade: '#110d10' },
  hide: ['body'],
  draw(layer, pose) {
    if (layer === 'under')
      return (
        <g>
          {/* capa con cuello alto */}
          <path d="M -70 262 C -76 210 -64 170 -44 150 L -60 112 L -26 140 L 26 140 L 60 112 L 44 150 C 64 170 76 210 70 262 Z" fill="#110d10" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <path d="M -54 120 L -30 142 L -40 150 Z M 54 120 L 30 142 L 40 150 Z" fill="#8e1b1b" />
        </g>
      );
    if (layer === 'body')
      return (
        <g>
          <path d="M -20 156 L 0 200 L 20 156 Z" fill="#ece6d9" stroke={INK} strokeWidth={2} />
          <path d="M -26 160 L -6 236 L -26 250 Z M 26 160 L 6 236 L 26 250 Z" fill="#7f1d1d" stroke={INK} strokeWidth={2} />
          {/* medallón con el símbolo del wifi */}
          <circle cx={0} cy={212} r={11} fill="#c9a227" stroke={INK} strokeWidth={2} />
          <g stroke={INK} strokeWidth={1.8} fill="none" strokeLinecap="round">
            <path d="M -6 210 Q 0 204 6 210" />
            <path d="M -3 213 Q 0 210 3 213" />
          </g>
          <circle cx={0} cy={216} r={1.4} fill={INK} />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* colmillos y ojeras de no dormir */}
          <path d="M -8 25 L -5 33 L -2 26 Z M 2 26 L 5 33 L 8 25 Z" fill="#fff" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
          <path d="M -28 16 Q -17 22 -6 16 M 6 16 Q 17 22 28 16" stroke="#6b4a7a" strokeWidth={2.2} fill="none" opacity={0.7} />
          {/* pico de viuda */}
          <path d="M -14 -34 L 0 -22 L 14 -34 Z" fill="#251a14" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        </g>
      );
    if (layer === 'over') {
      const [x, y] = rightHand(pose, 50);
      return (
        <g transform={`translate(${x} ${y - 6})`}>
          {/* router robado, con su lucecita */}
          <rect x={-16} y={-6} width={32} height={12} rx={3} fill="#2a2a33" stroke={INK} strokeWidth={2} />
          <path d="M -10 -6 L -14 -24 M 10 -6 L 14 -24" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
          <circle className="skin-sparks" cx={-6} cy={0} r={2} fill="#7dff7a" />
          <circle cx={2} cy={0} r={2} fill="#ff3d9a" />
        </g>
      );
    }
    return null;
  },
};

const PORCELAIN = '#f6eee8';
const BLONDE = '#e3c27a';

const nybuMuneca: SkinArt = {
  accent: '#e7a6c1',
  look: { skin: PORCELAIN, skinShade: '#dfd0c8' },
  body: { shirt: '#c7a3c9', shirtShade: '#a885ab' },
  hide: ['back', 'front', 'body'],
  draw(layer) {
    if (layer === 'back')
      return (
        <g fill={BLONDE} stroke={INK} strokeWidth={2.6}>
          {/* tirabuzones */}
          <path d="M -46 -10 C -62 -54 62 -54 46 -10 L 50 40 L -50 40 Z" />
          {[-1, 1].map((s) => (
            <g key={s} transform={`scale(${s} 1)`}>
              <path d="M -50 20 c -12 8 -4 18 -12 24 c -8 8 2 18 -6 26 c 10 4 18 -6 16 -14 c 6 -6 2 -18 8 -26 Z" />
              <path d="M -40 34 c -8 10 0 18 -6 28 c 8 2 14 -6 12 -14 Z" />
            </g>
          ))}
        </g>
      );
    if (layer === 'body')
      return (
        <g>
          {/* cuello de encaje y botones de nácar */}
          <path d="M -30 156 q 6 12 12 0 q 6 12 12 0 q 6 12 12 0 q 6 12 12 0 q 6 12 12 0" fill="#fbf5ee" stroke={INK} strokeWidth={2} />
          <Dots pts={[[0, 186], [0, 202], [0, 218]]} r={2.6} fill="#fbf5ee" />
          <path d="M -44 250 q 8 10 16 0 q 8 10 16 0 q 8 10 16 0 q 8 10 16 0 q 8 10 16 0" fill="#fbf5ee" stroke={INK} strokeWidth={2} />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* flequillo recto y lazo enorme */}
          <path d="M -42 -6 C -46 -48 46 -48 42 -6 L 34 -20 L 22 -10 L 10 -22 L 0 -10 L -10 -22 L -22 -10 L -34 -20 Z" fill={BLONDE} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <path d="M 0 -46 L -30 -66 L -32 -38 Z M 0 -46 L 30 -66 L 32 -38 Z" fill="#e7a6c1" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
          <circle cx={0} cy={-46} r={6} fill="#d0809f" stroke={INK} strokeWidth={2} />
          {/* coloretes pintados y la grieta */}
          <circle cx={-26} cy={22} r={6} fill="#e98fa5" opacity={0.6} />
          <circle cx={26} cy={22} r={6} fill="#e98fa5" opacity={0.6} />
          <path d="M 18 -28 L 12 -12 L 20 -4 L 14 6" stroke={INK} strokeWidth={1.6} fill="none" strokeLinejoin="round" />
          <path d="M 12 -12 L 4 -10" stroke={INK} strokeWidth={1.2} />
        </g>
      );
    return null;
  },
};

const BANDAGE = '#e8dfc8';

const ericMomia: SkinArt = {
  accent: '#c9bd9e',
  look: { skin: BANDAGE, skinShade: '#c9bd9e' },
  body: { shirt: BANDAGE, shirtShade: '#cbbf9f' },
  hands: BANDAGE,
  hide: ['front', 'body'],
  draw(layer) {
    const bands = (ys: number[], x1: number, x2: number) =>
      ys.map((y, i) => <path key={y} d={`M ${x1} ${y} Q 0 ${y + (i % 2 ? 6 : -6)} ${x2} ${y + 4}`} stroke="#9a8d6c" strokeWidth={2.6} fill="none" />);
    if (layer === 'body')
      return (
        <g>
          {bands([176, 192, 208, 224, 240, 254], -54, 54)}
          {/* babero con patito */}
          <path d="M -22 158 Q 0 168 22 158 L 20 194 Q 0 206 -20 194 Z" fill="#f4eedc" stroke={INK} strokeWidth={2.2} />
          <ellipse cx={0} cy={182} rx={7} ry={5} fill="#e7c33a" stroke={INK} strokeWidth={1.2} />
          <circle cx={5} cy={177} r={3.6} fill="#e7c33a" stroke={INK} strokeWidth={1.2} />
          <path d="M 8 177 l 4 1 l -4 1.4" fill="#e07a2f" />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {bands([-46, -32, -18], -44, 44)}
          {bands([34, 44], -36, 36)}
          {/* venda suelta que se balancea */}
          <path className="skin-loose" d="M 40 -24 C 60 -20 64 0 56 20 L 48 18 C 54 2 52 -12 38 -16 Z" fill={BANDAGE} stroke={INK} strokeWidth={2} />
          <EricBeard />
        </g>
      );
    return null;
  },
};

// ── CLÁSICA ──────────────────────────────────────────────────
const robertoPresentador: SkinArt = {
  accent: '#d8b24a',
  body: { shirt: '#17141d', shirtShade: '#0e0c12' },
  hide: ['body'],
  draw(layer, pose) {
    if (layer === 'body')
      return (
        <g>
          {/* camisa, solapas satinadas y pajarita */}
          <path d="M -22 156 L 0 230 L 22 156 Z" fill="#f4f1ea" stroke={INK} strokeWidth={2} />
          <path d="M -24 158 L -4 226 L -30 204 L -20 190 L -34 176 Z M 24 158 L 4 226 L 30 204 L 20 190 L 34 176 Z" fill="#2a2533" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <path d="M 0 166 L -16 158 L -16 174 Z M 0 166 L 16 158 L 16 174 Z" fill="#b3261e" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <circle cx={0} cy={166} r={3.4} fill="#8e1b1b" stroke={INK} strokeWidth={1.4} />
          <Dots pts={[[0, 192], [0, 208]]} r={2} fill="#17141d" />
          {/* clavel en el ojal y tarjetas en el bolsillo */}
          <circle cx={-36} cy={186} r={5} fill="#e98fa5" stroke={INK} strokeWidth={1.4} />
          <rect x={26} y={208} width={18} height={14} fill="#f1e4b8" stroke={INK} strokeWidth={1.4} transform="rotate(-8 35 215)" />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* tupé con brillo de laca */}
          <path d="M -40 -40 C -30 -70 26 -74 44 -42 C 30 -52 -10 -54 -40 -40 Z" fill="#2b211c" stroke={INK} strokeWidth={2.4} />
          <path d="M -16 -56 q 10 -6 24 -2" stroke="#7a6a5e" strokeWidth={2} fill="none" />
          <path className="skin-sparks" d="M 32 -64 l 2 -6 l 2 6 l 6 2 l -6 2 l -2 6 l -2 -6 l -6 -2 Z" fill="#fff2b0" />
        </g>
      );
    if (layer === 'over') {
      const [x, y] = rightHand(pose, 66);
      return (
        <g transform={`translate(${x} ${y}) rotate(${pose === 'up' ? 10 : -20})`}>
          {/* micrófono de mano con cable */}
          <path d="M 0 6 C 4 30 -14 40 -8 60" stroke={INK} strokeWidth={2} fill="none" />
          <rect x={-4} y={-22} width={8} height={30} rx={3} fill="#2a2a33" stroke={INK} strokeWidth={2} />
          <circle cx={0} cy={-28} r={8} fill="#9aa0a8" stroke={INK} strokeWidth={2} />
          <path d="M -6 -30 L 6 -30 M -6 -26 L 6 -26" stroke="#5a6068" strokeWidth={1.2} />
        </g>
      );
    }
    return null;
  },
};

const KHAKI = '#b89b6a';

const nataliaArqueologa: SkinArt = {
  accent: '#c9a227',
  body: { shirt: KHAKI, shirtShade: '#977d52' },
  hide: ['body'],
  hideProp: true,
  draw(layer, pose) {
    if (layer === 'body')
      return (
        <g>
          <path d="M -18 156 L 0 176 L 18 156" fill="#a3895c" stroke={INK} strokeWidth={2.4} />
          {/* pañuelo y bolsillos de explorar */}
          <path d="M -16 158 Q 0 170 16 158 L 6 180 L 0 172 L -6 180 Z" fill="#b3261e" stroke={INK} strokeWidth={1.8} />
          <rect x={-40} y={192} width={22} height={18} rx={2} fill="#a3895c" stroke={INK} strokeWidth={1.8} />
          <rect x={18} y={192} width={22} height={18} rx={2} fill="#a3895c" stroke={INK} strokeWidth={1.8} />
          {/* bandolera con el mapa enrollado */}
          <path d="M -40 162 L 40 248" stroke="#6b4a2e" strokeWidth={5} />
          <rect x={22} y={236} width={34} height={10} rx={5} fill="#efe4c8" stroke={INK} strokeWidth={1.6} transform="rotate(30 39 241)" />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* salacot */}
          <path d="M -40 -36 C -40 -78 40 -78 40 -36 Z" fill="#e2d1a4" stroke={INK} strokeWidth={SW} />
          <path d="M -58 -34 Q 0 -48 58 -34 Q 50 -22 0 -26 Q -50 -22 -58 -34 Z" fill="#d4c08e" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <path d="M -38 -42 Q 0 -50 38 -42" stroke="#6b4a2e" strokeWidth={4} fill="none" />
          <circle cx={0} cy={-76} r={3} fill="#d4c08e" stroke={INK} strokeWidth={1.6} />
          {/* polvo de excavación */}
          <circle cx={-24} cy={30} r={2.4} fill="#a3895c" opacity={0.6} />
          <circle cx={30} cy={-4} r={1.8} fill="#a3895c" opacity={0.6} />
        </g>
      );
    if (layer === 'over') {
      const [x, y] = rightHand(pose, 46);
      return (
        <g transform={`translate(${x} ${y}) rotate(${pose === 'up' ? -20 : -40})`}>
          {/* lupa */}
          <rect x={-3} y={-4} width={6} height={22} rx={2} fill="#6b4a2e" stroke={INK} strokeWidth={1.8} />
          <circle cx={0} cy={-16} r={12} fill="rgba(200,230,240,0.35)" stroke="#c9a227" strokeWidth={4} />
          <circle cx={0} cy={-16} r={12} fill="none" stroke={INK} strokeWidth={1.2} />
          <path d="M -6 -22 q 4 -4 8 -2" stroke="#fff" strokeWidth={2} fill="none" />
        </g>
      );
    }
    return null;
  },
};

const sergioFilosofo: SkinArt = {
  accent: '#7a9a4a',
  body: { shirt: '#efe9dc', shirtShade: '#d4cbb6' },
  hide: ['body'],
  draw(layer, pose) {
    if (layer === 'body')
      return (
        <g>
          {/* toga cruzada con pliegues y cordón */}
          <path d="M -50 164 C -10 170 20 210 46 260 L 30 262 C 10 220 -14 192 -50 182 Z" fill="#e4dccb" stroke={INK} strokeWidth={2.2} />
          <path d="M -30 200 Q -12 214 0 240 M -40 220 Q -26 236 -20 258 M 10 180 Q 24 200 30 218" stroke="#c4baa2" strokeWidth={2} fill="none" />
          <path d="M -48 232 Q 0 244 48 232" stroke="#a3171c" strokeWidth={3} fill="none" />
          <circle cx={36} cy={170} r={5} fill="#c9a227" stroke={INK} strokeWidth={1.4} />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* corona de laurel */}
          {[-1, 1].map((s) => (
            <g key={s} transform={`scale(${s} 1)`} fill="#7a9a4a" stroke={INK} strokeWidth={1.4}>
              <path d="M -6 -52 Q -30 -54 -46 -30" stroke="#5c7a32" strokeWidth={2.4} fill="none" />
              {[
                [-14, -56, -30],
                [-26, -52, -50],
                [-36, -44, -60],
                [-44, -34, -74],
              ].map(([x, y, r], i) => (
                <ellipse key={i} cx={x} cy={y} rx={7} ry={3.4} transform={`rotate(${r} ${x} ${y})`} />
              ))}
            </g>
          ))}
          {/* barba de pensador */}
          <path d="M -30 30 C -26 56 -12 64 0 64 C 12 64 26 56 30 30 C 22 42 12 44 0 42 C -12 44 -22 42 -30 30 Z" fill="#4a3528" stroke={INK} strokeWidth={2} />
          <path d="M -8 50 q 2 6 0 10 M 8 50 q 2 6 0 10" stroke="#6b5240" strokeWidth={1.6} fill="none" />
        </g>
      );
    if (layer === 'over') {
      const [x, y] = rightHand(pose, 50);
      return (
        <g transform={`translate(${x} ${y - 10}) rotate(${pose === 'up' ? 12 : -8})`}>
          {/* tablilla de cera con sus apuntes */}
          <rect x={-16} y={-20} width={32} height={26} rx={2} fill="#8a6a44" stroke={INK} strokeWidth={2} />
          <rect x={-12} y={-16} width={24} height={18} fill="#d9c08a" />
          <text x={-11} y={-3} fontFamily="monospace" fontWeight={700} fontSize={9} fill="#4a3528">Σ{'</>'}</text>
        </g>
      );
    }
    return null;
  },
};

const nybuAstronauta: SkinArt = {
  accent: '#58a6ff',
  body: { shirt: '#e9ecef', shirtShade: '#c7ccd2' },
  hide: ['body'],
  draw(layer) {
    if (layer === 'under')
      return <rect x={-50} y={150} width={100} height={70} rx={10} fill="#b8bec6" stroke={INK} strokeWidth={SW} />;
    if (layer === 'body')
      return (
        <g>
          {/* anillo del cuello, panel de mandos y estrella */}
          <path d="M -26 154 Q 0 168 26 154 L 26 162 Q 0 176 -26 162 Z" fill="#9aa3ad" stroke={INK} strokeWidth={2} />
          <rect x={-18} y={190} width={36} height={24} rx={3} fill="#3a4250" stroke={INK} strokeWidth={2} />
          <circle className="skin-sparks" cx={-9} cy={198} r={3} fill="#ff6b6b" />
          <circle cx={0} cy={198} r={3} fill="#7dff7a" />
          <circle cx={9} cy={198} r={3} fill="#ffd166" />
          <rect x={-12} y={206} width={24} height={4} fill="#58a6ff" />
          <path d="M -32 180 l 2.4 5 l 5.4 0.8 l -4 3.8 l 1 5.4 l -4.8 -2.6 l -4.8 2.6 l 1 -5.4 l -4 -3.8 l 5.4 -0.8 Z" fill="#ffd166" stroke={INK} strokeWidth={1.2} />
          <path d="M -44 236 L 44 236" stroke="#9aa3ad" strokeWidth={6} />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* casco de pecera (el moño flota dentro) */}
          <ellipse cx={0} cy={-12} rx={68} ry={78} fill="rgba(170,215,255,0.16)" stroke={INK} strokeWidth={SW} />
          <path d="M -44 -56 C -30 -76 -6 -82 12 -80" stroke="#fff" strokeWidth={5} fill="none" opacity={0.7} strokeLinecap="round" />
          <path d="M 48 20 q 6 -10 6 -22" stroke="#fff" strokeWidth={3} fill="none" opacity={0.5} strokeLinecap="round" />
        </g>
      );
    return null;
  },
};

const ericCientifico: SkinArt = {
  accent: '#7dff7a',
  body: { shirt: '#f1efe8', shirtShade: '#d6d2c6' },
  hide: ['front', 'body'],
  hideProp: true,
  draw(layer, pose) {
    if (layer === 'body')
      return (
        <g>
          {/* bata con solapas, corbata torcida y bolígrafos */}
          <path d="M -18 156 L 0 200 L 18 156 Z" fill="#8fb0c8" stroke={INK} strokeWidth={2} />
          <path d="M -3 168 L 3 168 L 8 206 L 0 214 L -4 204 Z" fill="#a3171c" stroke={INK} strokeWidth={1.6} transform="rotate(10 0 190)" />
          <path d="M -20 158 L -2 230 L -24 214 Z M 20 158 L 2 230 L 24 214 Z" fill="#e4e1d8" stroke={INK} strokeWidth={2} />
          <rect x={24} y={196} width={20} height={16} fill="#e4e1d8" stroke={INK} strokeWidth={1.6} />
          <path d="M 28 196 L 28 186 M 34 196 L 34 184 M 40 196 L 40 188" stroke="#2f6fb0" strokeWidth={2.4} strokeLinecap="round" />
          <path d="M -40 240 q 6 4 4 10" stroke="#7dff7a" strokeWidth={3} fill="none" opacity={0.7} />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* pelo eléctrico canoso */}
          <path
            d="M -46 6 L -62 -6 L -52 -18 L -68 -32 L -50 -38 L -56 -58 L -36 -52 L -30 -74 L -14 -58 L 0 -78 L 12 -58 L 30 -74 L 34 -52 L 56 -58 L 50 -38 L 68 -32 L 52 -18 L 62 -6 L 46 6 C 44 -30 30 -42 0 -42 C -30 -42 -44 -30 -46 6 Z"
            fill="#e9e6e0"
            stroke={INK}
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
          {/* gafas de laboratorio en la frente */}
          <path d="M -40 -30 Q 0 -40 40 -30" stroke="#3a3a3a" strokeWidth={5} fill="none" />
          <circle cx={-14} cy={-32} r={10} fill="rgba(125,255,122,0.35)" stroke={INK} strokeWidth={2.4} />
          <circle cx={14} cy={-32} r={10} fill="rgba(125,255,122,0.35)" stroke={INK} strokeWidth={2.4} />
          <EricBeard />
        </g>
      );
    if (layer === 'over') {
      const [x, y] = pose === 'hold' ? [22, 208] : pose === 'up' ? [58, 112] : [58, 236];
      return (
        <g transform={`translate(${x} ${y}) rotate(${pose === 'up' ? 14 : 0})`}>
          {/* matraz-biberón que burbujea */}
          <path d="M -5 -36 Q 0 -46 5 -36 L 5 -30 L -5 -30 Z" fill="#e9c39a" stroke={INK} strokeWidth={2} />
          <path d="M -6 -30 L 6 -30 L 6 -14 L 18 12 Q 20 16 14 16 L -14 16 Q -20 16 -18 12 L -6 -14 Z" fill="rgba(240,240,240,0.85)" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          <path d="M -12 2 L 12 2 L 16 12 Q 16 14 14 14 L -14 14 Q -16 14 -16 12 Z" fill="#7dff7a" opacity={0.85} />
          <g className="skin-bubbles" fill="#b8ffb6" stroke={INK} strokeWidth={0.8}>
            <circle cx={-3} cy={-2} r={2.2} />
            <circle cx={3} cy={-10} r={1.6} />
            <circle cx={0} cy={-40} r={2.4} />
          </g>
        </g>
      );
    }
    return null;
  },
};

// ── DIBUJOS ──────────────────────────────────────────────────
const HERO_RED = '#c8312f';

const robertoSuperagente: SkinArt = {
  accent: HERO_RED,
  body: { shirt: '#1f4fa8', shirtShade: '#173c80' },
  hands: HERO_RED,
  hide: ['body'],
  draw(layer) {
    if (layer === 'under')
      return (
        <path className="skin-cape" d="M -60 158 C -84 200 -88 236 -76 262 L 76 262 C 88 236 84 200 60 158 Z" fill={HERO_RED} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      );
    if (layer === 'body')
      return (
        <g>
          {/* escudo con rayo, cinturón y hebilla en forma de placa */}
          <path d="M -24 178 L 24 178 L 20 206 L 0 220 L -20 206 Z" fill="#ffd166" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          <path d="M 4 182 L -8 200 L 0 200 L -4 214 L 10 194 L 2 194 Z" fill={HERO_RED} stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
          <rect x={-60} y={236} width={120} height={10} fill="#ffd166" stroke={INK} strokeWidth={2} />
          <rect x={-10} y={232} width={20} height={18} rx={3} fill="#d8b24a" stroke={INK} strokeWidth={2} />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* antifaz con agujeros para los ojos */}
          <path
            d="M -44 4 C -40 -12 -22 -10 0 -2 C 22 -10 40 -12 44 4 C 40 20 24 22 0 12 C -24 22 -40 20 -44 4 Z M -26 4 a 9 7 0 1 0 18 0 a 9 7 0 1 0 -18 0 Z M 8 4 a 9 7 0 1 0 18 0 a 9 7 0 1 0 -18 0 Z"
            fill="#16110f"
            fillRule="evenodd"
          />
          <path d="M 44 4 L 58 -4 M 44 6 L 56 12" stroke="#16110f" strokeWidth={3} strokeLinecap="round" />
          {/* rizo heroico */}
          <path d="M 4 -44 C 18 -40 14 -26 4 -28 C -4 -30 0 -38 6 -36" stroke="#2b211c" strokeWidth={3.4} fill="none" strokeLinecap="round" />
        </g>
      );
    return null;
  },
};

const nataliaPirata: SkinArt = {
  accent: '#b3261e',
  body: { shirt: '#f1ece0', shirtShade: '#d6cfbf' },
  hide: ['body'],
  draw(layer) {
    if (layer === 'body')
      return (
        <g>
          {/* chaleco, fajín y cordones de la camisa */}
          <path d="M -46 168 L -18 160 L -14 250 L -46 250 Z M 46 168 L 18 160 L 14 250 L 46 250 Z" fill="#7f1d1d" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <path d="M -6 164 L 6 176 M 6 164 L -6 176 M -6 176 L 6 188" stroke="#6b4a2e" strokeWidth={1.6} />
          <rect x={-46} y={230} width={92} height={12} fill="#1d2b4a" stroke={INK} strokeWidth={2} />
          <circle cx={0} cy={236} r={5} fill="#e0c25a" stroke={INK} strokeWidth={1.6} />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* parche en el ojo */}
          <path d="M -46 -14 L 44 24" stroke={INK} strokeWidth={2.4} />
          <ellipse cx={17} cy={5} rx={11} ry={10} fill={INK} />
          {/* bicornio con calavera de mando de consola */}
          <path d="M -62 -30 C -40 -40 -30 -76 0 -76 C 30 -76 40 -40 62 -30 Q 0 -44 -62 -30 Z" fill="#1d1a1f" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <path d="M -58 -31 Q 0 -44 58 -31" stroke="#e0c25a" strokeWidth={2.4} fill="none" />
          <rect x={-12} y={-62} width={24} height={12} rx={6} fill="#ece6d9" stroke={INK} strokeWidth={1.4} />
          <circle cx={-5} cy={-56} r={2} fill={INK} />
          <circle cx={5} cy={-56} r={2} fill={INK} />
          <path d="M -10 -46 L 10 -38 M 10 -46 L -10 -38" stroke="#ece6d9" strokeWidth={2.4} strokeLinecap="round" />
        </g>
      );
    if (layer === 'over')
      return (
        <g transform="translate(-44 146)">
          {/* loro en el hombro */}
          <path d="M 4 4 C 18 10 22 30 16 40 L 8 30 Z" fill="#2f6fb0" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
          <ellipse cx={0} cy={-6} rx={12} ry={16} fill="#3f9a57" stroke={INK} strokeWidth={2.2} />
          <circle cx={-2} cy={-20} r={9} fill="#3f9a57" stroke={INK} strokeWidth={2.2} />
          <path d="M -10 -20 Q -18 -18 -14 -10 Q -10 -14 -8 -14 Z" fill="#e0c25a" stroke={INK} strokeWidth={1.6} />
          <circle cx={-3} cy={-22} r={2.2} fill="#fff" stroke={INK} strokeWidth={1} />
          <circle cx={-3.4} cy={-22} r={1} fill={INK} />
          <path d="M 4 -8 Q 10 -2 6 6" stroke="#b3261e" strokeWidth={3} fill="none" strokeLinecap="round" />
        </g>
      );
    return null;
  },
};

const METAL = '#b9c4cc';

const sergioRobot: SkinArt = {
  accent: '#58e1ff',
  look: { skin: METAL, skinShade: '#93a0aa' },
  body: { shirt: '#7f8c96', shirtShade: '#66727b' },
  hands: '#5e6a73',
  hide: ['front', 'body'],
  draw(layer) {
    if (layer === 'body')
      return (
        <g>
          {/* panel del pecho con luces y dial */}
          <rect x={-26} y={180} width={52} height={40} rx={4} fill="#4a555e" stroke={INK} strokeWidth={2.4} />
          <g className="skin-sparks">
            <circle cx={-14} cy={192} r={3.4} fill="#ff6b6b" />
            <circle cx={-2} cy={192} r={3.4} fill="#ffd166" />
          </g>
          <circle cx={10} cy={192} r={3.4} fill="#7dff7a" />
          <circle cx={0} cy={208} r={7} fill="#cfd6db" stroke={INK} strokeWidth={1.6} />
          <path d="M 0 208 L 4 203" stroke={INK} strokeWidth={1.6} />
          <Dots pts={[[-50, 172], [50, 172], [-50, 248], [50, 248]]} r={2.6} fill="#cfd6db" />
          <text x={-18} y={240} fontFamily="monospace" fontWeight={700} fontSize={10} fill="#cfd6db">SRG-0</text>
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* cabeza cuadrada de chapa */}
          <path d="M -46 -10 L -46 -50 Q -46 -58 -38 -58 L 38 -58 Q 46 -58 46 -50 L 46 -10 Q 40 -30 0 -32 Q -40 -30 -46 -10 Z" fill="#a7b3bc" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <Dots pts={[[-36, -48], [36, -48], [-36, -38], [36, -38]]} r={2} fill="#d9e0e4" />
          {/* antena con luz */}
          <path d="M 0 -58 L 0 -78" stroke={INK} strokeWidth={3} />
          <circle className="skin-sparks" cx={0} cy={-82} r={5} fill="#ff6b6b" stroke={INK} strokeWidth={2} />
          {/* tornillos-oreja */}
          <rect x={-56} y={-4} width={10} height={18} rx={2} fill="#7f8c96" stroke={INK} strokeWidth={2} />
          <rect x={46} y={-4} width={10} height={18} rx={2} fill="#7f8c96" stroke={INK} strokeWidth={2} />
          {/* visor (las gafas, ahora de serie) */}
          <rect x={-36} y={-8} width={72} height={22} rx={6} fill="rgba(88,225,255,0.28)" stroke={INK} strokeWidth={3} />
          <path d="M -30 -2 L -18 -2" stroke="#fff" strokeWidth={2} opacity={0.7} strokeLinecap="round" />
          <path d="M -4 30 L 4 30 M -10 34 L 10 34" stroke="#7f8c96" strokeWidth={1.6} />
        </g>
      );
    return null;
  },
};

const nybuHada: SkinArt = {
  accent: '#9fd3a8',
  body: { shirt: '#9fd3a8', shirtShade: '#79b285' },
  hide: ['body'],
  draw(layer, pose) {
    if (layer === 'under')
      return (
        <g className="skin-wings" fill="rgba(200,240,255,0.55)" stroke={INK} strokeWidth={2}>
          {/* alas de libélula */}
          {[-1, 1].map((s) => (
            <g key={s} transform={`scale(${s} 1)`}>
              <path d="M -10 180 C -40 120 -92 110 -86 146 C -80 172 -40 186 -10 184 Z" />
              <path d="M -10 190 C -40 200 -78 236 -64 250 C -50 262 -20 222 -10 196 Z" />
              <path d="M -20 176 Q -54 140 -76 140" stroke="#9fd3e8" strokeWidth={1.4} fill="none" />
            </g>
          ))}
        </g>
      );
    if (layer === 'body')
      return (
        <g>
          {/* corpiño de hojas y falda de pétalos */}
          <path d="M -18 156 Q 0 176 18 156" fill="none" stroke={INK} strokeWidth={2.2} />
          <path d="M 0 176 Q -8 186 0 196 Q 8 186 0 176 Z M -12 196 Q -20 206 -12 216 Q -4 206 -12 196 Z M 12 196 Q 4 206 12 216 Q 20 206 12 196 Z" fill="#5c9a5a" stroke={INK} strokeWidth={1.4} />
          <path d="M -46 234 Q -36 262 -22 236 Q -10 262 0 236 Q 10 262 22 236 Q 36 262 46 234 Z" fill="#e7a6c1" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* corona de flores */}
          {[
            [-36, -32, '#ffd166'],
            [-22, -46, '#e7a6c1'],
            [-6, -52, '#ffffff'],
            [10, -52, '#e7a6c1'],
            [26, -46, '#ffd166'],
            [38, -32, '#ffffff'],
          ].map(([x, y, c], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse key={a} cx={0} cy={-5} rx={3.4} ry={5} fill={c as string} stroke={INK} strokeWidth={1} transform={`rotate(${a})`} />
              ))}
              <circle r={2.6} fill="#e07a2f" />
            </g>
          ))}
          {/* purpurina en las mejillas */}
          <g fill="#fff2b0">
            <circle cx={-30} cy={20} r={1.4} />
            <circle cx={-26} cy={26} r={1} />
            <circle cx={30} cy={20} r={1.4} />
            <circle cx={26} cy={26} r={1} />
          </g>
        </g>
      );
    if (layer === 'over') {
      const [x, y] = rightHand(pose, 44);
      return (
        <g transform={`translate(${x} ${y}) rotate(${pose === 'up' ? -10 : -30})`}>
          <path d="M 0 0 L 0 -34" stroke="#c9a227" strokeWidth={3} strokeLinecap="round" />
          <path d="M 0 -50 l 3.6 7.4 l 8 1.2 l -5.8 5.6 l 1.4 8 l -7.2 -3.8 l -7.2 3.8 l 1.4 -8 l -5.8 -5.6 l 8 -1.2 Z" fill="#ffd166" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
          <g className="skin-sparks" fill="#fff2b0">
            <circle cx={12} cy={-54} r={2} />
            <circle cx={-12} cy={-58} r={1.6} />
            <circle cx={4} cy={-64} r={1.2} />
          </g>
        </g>
      );
    }
    return null;
  },
};

const DRAGON = '#5aa36a';
const DRAGON_DARK = '#42804f';

const ericDragon: SkinArt = {
  accent: DRAGON,
  body: { shirt: DRAGON, shirtShade: DRAGON_DARK },
  hands: DRAGON,
  hide: ['front', 'body'],
  draw(layer) {
    if (layer === 'under')
      return (
        <g stroke={INK} strokeWidth={SW} strokeLinejoin="round">
          {/* alitas y cola con pinchos */}
          {[-1, 1].map((s) => (
            <path key={s} transform={`scale(${s} 1)`} d="M -40 170 C -70 140 -96 150 -94 176 L -84 170 L -80 186 L -70 178 L -64 194 Z" fill={DRAGON_DARK} />
          ))}
          <path d="M 40 236 C 76 240 92 216 84 196 L 92 190 L 78 186 C 80 210 64 224 40 222 Z" fill={DRAGON} />
          <path d="M 62 226 l 4 -10 l 6 8 M 74 216 l 6 -8 l 4 9" fill="#ffd166" strokeWidth={1.6} />
        </g>
      );
    if (layer === 'back') return <HoodBack color={DRAGON} />;
    if (layer === 'body')
      return (
        <g>
          {/* barriga de escamas */}
          <path d="M -24 162 Q 0 154 24 162 Q 30 216 0 250 Q -30 216 -24 162 Z" fill="#ffd98a" stroke={INK} strokeWidth={2.2} />
          <path d="M -22 180 Q 0 188 22 180 M -22 198 Q 0 206 22 198 M -18 216 Q 0 224 18 216 M -10 234 Q 0 240 10 234" stroke="#c9a24a" strokeWidth={1.8} fill="none" />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* cuernecitos y cresta */}
          {[-1, 1].map((s) => (
            <path key={s} transform={`scale(${s} 1)`} d="M -30 -56 C -40 -68 -38 -78 -30 -82 C -30 -72 -22 -66 -16 -60 Z" fill="#f4eedc" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          ))}
          <path d="M -10 -64 L 0 -82 L 10 -64 Z" fill="#ffd166" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <HoodRim color={DRAGON} shade="#8fd19c" />
          {/* nariz con humito */}
          <circle cx={-4} cy={13} r={1.8} fill={INK} />
          <circle cx={4} cy={13} r={1.8} fill={INK} />
          <g className="skin-smoke" fill="#e8e4dc" stroke={INK} strokeWidth={1}>
            <circle cx={-20} cy={-8} r={4} />
            <circle cx={-28} cy={-16} r={3} />
          </g>
          <EricBeard />
        </g>
      );
    return null;
  },
};

// ── GLOBAL ───────────────────────────────────────────────────
const FUR = '#efe6d2';

const robertoPolar: SkinArt = {
  accent: '#e05a3a',
  body: { shirt: '#c8312f', shirtShade: '#9e2422' },
  hands: '#2a2a33',
  hide: ['body'],
  draw(layer) {
    if (layer === 'back') return <HoodBack color="#b02a28" />;
    if (layer === 'body')
      return (
        <g>
          {/* cremallera, parches y borde de piel */}
          <path d="M 0 160 L 0 252" stroke="#d9d4ca" strokeWidth={3} strokeDasharray="3 3" />
          <rect x={22} y={184} width={24} height={14} rx={2} fill="#f4f1ea" stroke={INK} strokeWidth={1.6} />
          <path d="M 34 186 L 34 196 M 26 191 L 42 191" stroke="#2f6fb0" strokeWidth={2.4} />
          <path d="M -66 254 q 6 -8 12 0 q 6 -8 12 0 q 6 -8 12 0 q 6 -8 12 0 q 6 -8 12 0 q 6 -8 12 0 q 6 -8 12 0 q 6 -8 12 0 q 6 -8 12 0 q 6 -8 12 0 q 6 -8 12 0 L 66 262 L -66 262 Z" fill={FUR} stroke={INK} strokeWidth={2} />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          <HoodRim color="#b02a28" shade="#e05a3a" />
          {/* borde de piel esponjoso */}
          <path
            d="M -46 30 q -12 -10 -6 -24 q -12 -12 -2 -26 q -6 -16 8 -24 q 2 -16 18 -18 q 8 -12 24 -8 q 12 -10 26 0 q 16 -2 22 10 q 14 4 14 20 q 12 10 4 24 q 8 14 -6 24 q 4 12 -8 18 L 40 22 C 42 -12 26 -38 0 -38 C -26 -38 -42 -12 -40 22 Z"
            fill={FUR}
            stroke={INK}
            strokeWidth={2.4}
            strokeLinejoin="round"
          />
          {/* gafas de nieve en la frente y escarcha en la barba */}
          <rect x={-30} y={-34} width={60} height={14} rx={7} fill="#2a2a33" stroke={INK} strokeWidth={2} />
          <rect x={-26} y={-31} width={22} height={8} rx={4} fill="#e8a33a" />
          <rect x={4} y={-31} width={22} height={8} rx={4} fill="#e8a33a" />
          <g fill="#ffffff">
            <circle cx={-24} cy={36} r={1.6} />
            <circle cx={-10} cy={44} r={1.6} />
            <circle cx={8} cy={44} r={1.6} />
            <circle cx={22} cy={38} r={1.6} />
          </g>
        </g>
      );
    if (layer === 'over')
      return (
        <g className="skin-snow" fill="#ffffff" opacity={0.9}>
          <circle cx={-80} cy={40} r={2.4} />
          <circle cx={76} cy={70} r={2} />
          <circle cx={-70} cy={120} r={1.8} />
          <circle cx={84} cy={140} r={2.4} />
          <circle cx={-86} cy={200} r={2} />
        </g>
      );
    return null;
  },
};

const LEATHER = '#7a4a2a';

const nataliaAviadora: SkinArt = {
  accent: '#c98b4e',
  body: { shirt: LEATHER, shirtShade: '#5c3720' },
  hide: ['front', 'body'],
  draw(layer) {
    if (layer === 'under')
      return (
        <path className="skin-scarf" d="M 10 160 C 40 150 70 168 96 150 C 92 164 98 172 90 178 C 70 184 44 172 18 176 Z" fill="#f4f1ea" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      );
    if (layer === 'body')
      return (
        <g>
          {/* cuello de borrego, cremallera y alas de piloto */}
          <path d="M -36 158 Q -20 176 0 168 Q 20 176 36 158 L 30 150 Q 0 162 -30 150 Z" fill={FUR} stroke={INK} strokeWidth={2.2} />
          <path d="M -12 168 Q 0 176 12 168 L 8 184 Q 0 188 -8 184 Z" fill="#f4f1ea" stroke={INK} strokeWidth={1.8} />
          <path d="M 4 186 L 6 256" stroke="#c9a227" strokeWidth={2} />
          <path d="M -40 196 Q -32 190 -24 196 Q -16 190 -8 196 M -24 196 l 0 6" stroke="#c9a227" strokeWidth={2.4} fill="none" />
          <circle cx={-24} cy={198} r={3} fill="#c9a227" stroke={INK} strokeWidth={1} />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* gorro de cuero con orejeras, rizos asomando y gafas de vuelo */}
          <circle cx={-40} cy={20} r={10} fill="#4a2d1f" stroke={INK} strokeWidth={2.4} />
          <circle cx={40} cy={20} r={10} fill="#4a2d1f" stroke={INK} strokeWidth={2.4} />
          <path d="M -48 22 C -54 -50 54 -50 48 22 L 36 30 L 36 6 C 30 -20 -30 -20 -36 6 L -36 30 Z" fill={LEATHER} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <path d="M 0 -44 L 0 -18" stroke="#5c3720" strokeWidth={2} />
          <path d="M -44 -14 Q 0 -26 44 -14" stroke="#3a2414" strokeWidth={5} fill="none" />
          <circle cx={-16} cy={-20} r={11} fill="rgba(160,210,230,0.5)" stroke="#c9a227" strokeWidth={3} />
          <circle cx={16} cy={-20} r={11} fill="rgba(160,210,230,0.5)" stroke="#c9a227" strokeWidth={3} />
          <path d="M -22 -24 l 4 -3 M 10 -24 l 4 -3" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
        </g>
      );
    return null;
  },
};

const BRASS = '#c9973a';

const sergioBuzo: SkinArt = {
  accent: BRASS,
  body: { shirt: '#6b6a58', shirtShade: '#53523f' },
  hands: '#3a3a33',
  hide: ['body'],
  draw(layer) {
    if (layer === 'body')
      return (
        <g>
          {/* peto de latón atornillado */}
          <path d="M -52 168 Q 0 146 52 168 L 46 196 Q 0 214 -46 196 Z" fill={BRASS} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
          <Dots pts={[[-40, 180], [-20, 190], [0, 194], [20, 190], [40, 180]]} r={3} fill="#e7c06a" />
          <path d="M -46 236 L 46 236" stroke="#3a3a33" strokeWidth={8} />
          <rect x={-8} y={230} width={16} height={12} fill="#8b8f94" stroke={INK} strokeWidth={1.6} />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* escafandra con ojo de buey: la cara (y las gafas) se ven por dentro */}
          <path
            d="M -66 -4 a 66 70 0 1 0 132 0 a 66 70 0 1 0 -132 0 Z M -42 8 a 42 42 0 1 0 84 0 a 42 42 0 1 0 -84 0 Z"
            fill={BRASS}
            fillRule="evenodd"
            stroke={INK}
            strokeWidth={SW}
          />
          <circle cx={0} cy={8} r={42} fill="rgba(170,220,230,0.14)" stroke="#8a6420" strokeWidth={6} />
          <circle cx={0} cy={8} r={42} fill="none" stroke={INK} strokeWidth={2} />
          <Dots pts={[[0, -40], [34, -20], [-34, -20], [44, 18], [-44, 18], [30, 46], [-30, 46]]} r={3} fill="#e7c06a" />
          <path d="M -40 -54 C -24 -70 10 -74 30 -64" stroke="#f0d48a" strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.8} />
          <rect x={56} y={-14} width={14} height={20} rx={3} fill="#8a6420" stroke={INK} strokeWidth={2} />
          <g className="skin-bubbles" fill="rgba(200,240,255,0.7)" stroke={INK} strokeWidth={1}>
            <circle cx={74} cy={-30} r={4} />
            <circle cx={80} cy={-50} r={3} />
            <circle cx={72} cy={-66} r={2.4} />
          </g>
        </g>
      );
    return null;
  },
};

const nybuTurista: SkinArt = {
  accent: '#f2a541',
  body: { shirt: '#2fa3a0', shirtShade: '#23807e' },
  hide: ['body'],
  draw(layer, pose) {
    if (layer === 'body')
      return (
        <g>
          {/* camisa de flores y cámara colgada */}
          <path d="M -18 156 L 0 176 L 18 156" fill="#27908d" stroke={INK} strokeWidth={2.2} />
          {[
            [-30, 196],
            [28, 186],
            [-12, 240],
            [30, 236],
            [-36, 230],
          ].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`} fill="#ffd166">
              {[0, 90, 180, 270].map((a) => (
                <ellipse key={a} cx={0} cy={-4} rx={3} ry={4} transform={`rotate(${a})`} fill={i % 2 ? '#e7a6c1' : '#ffd166'} />
              ))}
              <circle r={2} fill="#e07a2f" />
            </g>
          ))}
          <path d="M -24 158 L -6 204 M 24 158 L 6 204" stroke={INK} strokeWidth={2} />
          <rect x={-16} y={200} width={32} height={22} rx={4} fill="#2a2a33" stroke={INK} strokeWidth={2} />
          <circle cx={0} cy={211} r={7} fill="#58a6ff" stroke="#9aa0a8" strokeWidth={2.4} />
          <rect x={8} y={196} width={6} height={4} fill="#9aa0a8" />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          {/* sombrero de paja con cinta y gafas de sol encima */}
          <ellipse cx={0} cy={-36} rx={70} ry={14} fill="#e6cf8f" stroke={INK} strokeWidth={SW} />
          <path d="M -38 -38 C -38 -100 38 -100 38 -38 Z" fill="#e6cf8f" stroke={INK} strokeWidth={SW} />
          <path d="M -36 -44 Q 0 -50 36 -44 L 36 -38 Q 0 -44 -36 -38 Z" fill="#e07a2f" stroke={INK} strokeWidth={1.6} />
          <path d="M -50 -40 l 6 4 M -30 -30 l 4 6 M 40 -30 l 4 6 M 56 -40 l 6 4" stroke="#c4a862" strokeWidth={1.4} />
          <rect x={-26} y={-60} width={20} height={11} rx={4} fill="#16110f" />
          <rect x={6} y={-60} width={20} height={11} rx={4} fill="#16110f" />
          <path d="M -6 -56 L 6 -56" stroke="#16110f" strokeWidth={2.4} />
        </g>
      );
    if (layer === 'over') {
      const [x, y] = rightHand(pose, 44);
      return (
        <g transform={`translate(${x} ${y - 4}) rotate(${pose === 'up' ? 0 : -15})`}>
          {/* helado de tres bolas */}
          <path d="M -8 -6 L 8 -6 L 0 16 Z" fill="#d9a35a" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
          <circle cx={0} cy={-12} r={8} fill="#f4eedc" stroke={INK} strokeWidth={1.8} />
          <circle cx={-4} cy={-24} r={7} fill="#e7a6c1" stroke={INK} strokeWidth={1.8} />
          <circle cx={4} cy={-32} r={6} fill="#9fd3a8" stroke={INK} strokeWidth={1.8} />
        </g>
      );
    }
    return null;
  },
};

const ericCapitan: SkinArt = {
  accent: '#1d2b4a',
  body: { shirt: '#1d2b4a', shirtShade: '#141f36' },
  hide: ['front', 'body'],
  hideProp: true,
  draw(layer, pose) {
    if (layer === 'body')
      return (
        <g>
          {/* chaqueta cruzada, botones dorados y charreteras */}
          <path d="M -20 156 L 0 178 L 20 156" fill="#f4f1ea" stroke={INK} strokeWidth={2.2} />
          <Dots pts={[[-14, 194], [14, 194], [-14, 214], [14, 214], [-14, 234], [14, 234]]} r={3} />
          {[-1, 1].map((s) => (
            <g key={s} transform={`scale(${s} 1)`}>
              <path d="M -56 166 L -34 160 L -34 170 L -56 176 Z" fill="#c9a227" stroke={INK} strokeWidth={1.6} />
              <path d="M -54 176 l 0 6 M -48 174 l 0 6 M -42 172 l 0 6" stroke="#c9a227" strokeWidth={1.6} />
            </g>
          ))}
          <path d="M -50 250 L -30 250" stroke="#c9a227" strokeWidth={3} />
        </g>
      );
    if (layer === 'front')
      return (
        <g>
          <path d="M -46 -8 C -48 6 -44 14 -40 20 L -38 -6 Z" fill="#e9e6e0" stroke={INK} strokeWidth={2} />
          <path d="M 46 -8 C 48 6 44 14 40 20 L 38 -6 Z" fill="#e9e6e0" stroke={INK} strokeWidth={2} />
          <EricBeard />
          {/* gorra de capitán con ancla */}
          <path d="M -50 -24 C -56 -54 -20 -66 0 -66 C 20 -66 56 -54 50 -24 Z" fill="#f4f1ea" stroke={INK} strokeWidth={SW} />
          <rect x={-48} y={-28} width={96} height={12} fill="#16110f" stroke={INK} strokeWidth={2} />
          <path d="M -48 -16 Q 0 -4 48 -16 Q 40 -10 0 -6 Q -40 -10 -48 -16 Z" fill="#16110f" stroke={INK} strokeWidth={2} />
          <path d="M -30 -22 L 30 -22" stroke="#c9a227" strokeWidth={2} />
          <g stroke="#c9a227" strokeWidth={2.2} fill="none" strokeLinecap="round">
            <path d="M 0 -52 L 0 -36 M -6 -46 L 6 -46 M -8 -40 Q 0 -32 8 -40" />
            <circle cx={0} cy={-55} r={2.6} />
          </g>
        </g>
      );
    if (layer === 'over') {
      const [x, y] = pose === 'hold' ? [22, 208] : pose === 'up' ? [58, 112] : [58, 236];
      return (
        <g transform={`translate(${x} ${y}) rotate(${pose === 'up' ? 14 : 0})`}>
          {/* botella con un mensaje dentro */}
          <rect x={-4} y={-40} width={8} height={6} fill="#a07a4a" stroke={INK} strokeWidth={1.6} />
          <path d="M -4 -34 L 4 -34 L 4 -24 Q 12 -20 12 -10 L 12 12 Q 12 16 8 16 L -8 16 Q -12 16 -12 12 L -12 -10 Q -12 -20 -4 -24 Z" fill="rgba(90,170,120,0.55)" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
          <rect x={-6} y={-10} width={12} height={20} rx={4} fill="#efe4c8" stroke="#a08a5a" strokeWidth={1.2} transform="rotate(12)" />
          <path d="M -8 -16 L -8 6" stroke="#fff" strokeWidth={2} opacity={0.6} strokeLinecap="round" />
        </g>
      );
    }
    return null;
  },
};

export function skinArt(character: CharacterId, skin: string | undefined): SkinArt | undefined {
  return skin ? SKIN_ART[`${character}:${skin}`] : undefined;
}

export const SKIN_ART: Partial<Record<`${CharacterId}:${string}`, SkinArt>> = {
  'roberto:gamer': robertoGamer,
  'roberto:futbolista': robertoFutbolista,
  'natalia:nebelung': nataliaNebelung,
  'natalia:vigilante': nataliaVigilante,
  'sergio:podenco': sergioPodenco,
  'sergio:gnomo': sergioGnomo,
  'nybu:gryffindor': nybuGryffindor,
  'nybu:mimo': nybuMimo,
  'eric:cocker': ericCocker,
  'eric:banano': ericBanano,
  'roberto:zombi': robertoZombi,
  'roberto:presentador': robertoPresentador,
  'roberto:superagente': robertoSuperagente,
  'roberto:polar': robertoPolar,
  'natalia:maldita': nataliaMaldita,
  'natalia:arqueologa': nataliaArqueologa,
  'natalia:pirata': nataliaPirata,
  'natalia:aviadora': nataliaAviadora,
  'sergio:vampiro': sergioVampiro,
  'sergio:filosofo': sergioFilosofo,
  'sergio:robot': sergioRobot,
  'sergio:buzo': sergioBuzo,
  'nybu:muneca': nybuMuneca,
  'nybu:astronauta': nybuAstronauta,
  'nybu:hada': nybuHada,
  'nybu:turista': nybuTurista,
  'eric:momia': ericMomia,
  'eric:cientifico': ericCientifico,
  'eric:dragon': ericDragon,
  'eric:capitan': ericCapitan,
};
