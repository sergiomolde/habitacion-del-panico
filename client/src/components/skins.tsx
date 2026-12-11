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
};
