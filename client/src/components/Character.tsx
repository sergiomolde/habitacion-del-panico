import { SKINS, type CharacterId, type Expression } from '@hdp/shared';
import { memo, type ReactNode } from 'react';
import { useProfile } from '../lib/profile';
import { INK, SKIN_ART, SW, SergioGlasses } from './skins';

// ─────────────────────────────────────────────────────────────
// Ilustraciones vectoriales de los cinco protagonistas.
// Rasgos distintivos (según la descripción del equipo):
//   ROBERTO  · fuerte, policía, tipo duro (uniforme, placa, emisora)
//   NATALIA  · pelo rizado, consola portátil
//   SERGIO   · gafas, informático (sudadera)
//   NYBU     · moño, aire inocente
//   ERIC     · gorra, pelo canoso, biberón
// Cada uno tiene 7 expresiones. Si se dispone de ilustraciones finales,
// basta con sustituir este componente manteniendo la misma interfaz.
// ─────────────────────────────────────────────────────────────

interface Look {
  skin: string;
  skinShade: string;
  headRx: number;
  headRy: number;
  jaw: number; // 0 redondo … 1 cuadrado
  eyeScale: number;
  blush: boolean;
}

const LOOKS: Record<CharacterId, Look> = {
  roberto: { skin: '#c99672', skinShade: '#a9775a', headRx: 47, headRy: 50, jaw: 1, eyeScale: 0.9, blush: false },
  natalia: { skin: '#e3b593', skinShade: '#c8957a', headRx: 44, headRy: 47, jaw: 0, eyeScale: 1.05, blush: true },
  sergio: { skin: '#e8c3a0', skinShade: '#cfa283', headRx: 44, headRy: 49, jaw: 0.4, eyeScale: 1, blush: false },
  nybu: { skin: '#f2d2b6', skinShade: '#ddb497', headRx: 43, headRy: 45, jaw: 0, eyeScale: 1.2, blush: true },
  eric: { skin: '#d5a684', skinShade: '#b98a6b', headRx: 46, headRy: 49, jaw: 0.6, eyeScale: 0.95, blush: false },
};

function headPath(l: Look): string {
  const { headRx: rx, headRy: ry, jaw } = l;
  const jw = rx * (0.62 + jaw * 0.25);
  return `M ${-rx} -4 C ${-rx} ${-ry - 6} ${rx} ${-ry - 6} ${rx} -4 C ${rx} ${ry * 0.55} ${jw} ${ry} 0 ${ry} C ${-jw} ${ry} ${-rx} ${ry * 0.55} ${-rx} -4 Z`;
}

// ── Cara ─────────────────────────────────────────────────────
function Eyes({ e, s }: { e: Expression; s: number }) {
  const xs = [-17, 17];
  const y = 4;
  switch (e) {
    case 'feliz':
    case 'celebrando':
      return (
        <g fill="none" stroke={INK} strokeWidth={SW} strokeLinecap="round">
          {xs.map((x) => (
            <path key={x} d={`M ${x - 7 * s} ${y + 2} Q ${x} ${y - 7 * s} ${x + 7 * s} ${y + 2}`} />
          ))}
        </g>
      );
    case 'asustado':
      return (
        <g>
          {xs.map((x) => (
            <g key={x}>
              <circle cx={x} cy={y} r={7.5 * s} fill="#fbf6ec" stroke={INK} strokeWidth={2.4} />
              <circle cx={x} cy={y + 1} r={2.4 * s} fill={INK} />
            </g>
          ))}
        </g>
      );
    case 'sorprendido':
      return (
        <g>
          {xs.map((x) => (
            <g key={x}>
              <circle cx={x} cy={y} r={7 * s} fill="#fbf6ec" stroke={INK} strokeWidth={2.4} />
              <circle cx={x} cy={y} r={3.8 * s} fill={INK} />
              <circle cx={x + 1.5} cy={y - 1.6} r={1.2} fill="#fff" />
            </g>
          ))}
        </g>
      );
    case 'triste':
      return (
        <g>
          {xs.map((x) => (
            <g key={x}>
              <ellipse cx={x} cy={y + 2} rx={3.6 * s} ry={4.4 * s} fill={INK} />
              <path d={`M ${x - 7} ${y - 3 + (x < 0 ? 2 : -1)} L ${x + 7} ${y - 3 + (x < 0 ? -1 : 2)}`} stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
            </g>
          ))}
        </g>
      );
    case 'pensativo':
      return (
        <g>
          {xs.map((x) => (
            <g key={x}>
              <ellipse cx={x + 2.5} cy={y - 1.5} rx={3.8 * s} ry={4.8 * s} fill={INK} />
              <path d={`M ${x - 7} ${y - 4} L ${x + 7} ${y - 4}`} stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
            </g>
          ))}
        </g>
      );
    default:
      return (
        <g>
          {xs.map((x) => (
            <g key={x}>
              <ellipse cx={x} cy={y} rx={4 * s} ry={5.4 * s} fill={INK} />
              <circle cx={x + 1.4} cy={y - 2} r={1.3} fill="#fff" />
            </g>
          ))}
        </g>
      );
  }
}

function Brows({ e, color }: { e: Expression; color: string }) {
  const p = (d: string, k: string) => <path key={k} d={d} stroke={color} strokeWidth={4} strokeLinecap="round" fill="none" />;
  switch (e) {
    case 'feliz':
    case 'celebrando':
      return <g>{[p('M -25 -11 Q -17 -17 -9 -12', 'l'), p('M 9 -12 Q 17 -17 25 -11', 'r')]}</g>;
    case 'triste':
      return <g>{[p('M -25 -8 L -10 -14', 'l'), p('M 10 -14 L 25 -8', 'r')]}</g>;
    case 'asustado':
      return <g>{[p('M -25 -13 L -10 -19', 'l'), p('M 10 -19 L 25 -13', 'r')]}</g>;
    case 'sorprendido':
      return <g>{[p('M -25 -16 Q -17 -23 -9 -17', 'l'), p('M 9 -17 Q 17 -23 25 -16', 'r')]}</g>;
    case 'pensativo':
      return <g>{[p('M -25 -11 L -9 -11', 'l'), p('M 9 -15 Q 17 -20 25 -14', 'r')]}</g>;
    default:
      return <g>{[p('M -25 -10 Q -17 -14 -9 -11', 'l'), p('M 9 -11 Q 17 -14 25 -10', 'r')]}</g>;
  }
}

function Mouth({ e }: { e: Expression }) {
  switch (e) {
    case 'feliz':
      return (
        <g>
          <path d="M -12 21 Q 0 36 12 21 Z" fill="#5a1d1d" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
          <path d="M -6 28 Q 0 33 6 28" fill="#d97a78" />
        </g>
      );
    case 'celebrando':
      return (
        <g>
          <path d="M -14 19 Q 0 42 14 19 Z" fill="#5a1d1d" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
          <path d="M -12 20 L 12 20 L 11 23 L -11 23 Z" fill="#fbf6ec" />
          <path d="M -7 31 Q 0 37 7 31" fill="#d97a78" />
        </g>
      );
    case 'triste':
      return <path d="M -9 29 Q 0 21 9 29" fill="none" stroke={INK} strokeWidth={SW} strokeLinecap="round" />;
    case 'asustado':
      return (
        <g>
          <path d="M -10 22 Q -5 18 0 22 Q 5 18 10 22 Q 11 33 0 34 Q -11 33 -10 22 Z" fill="#3a1414" stroke={INK} strokeWidth={2.4} />
          <path d="M -8 23 L 8 23" stroke="#fbf6ec" strokeWidth={2.4} />
        </g>
      );
    case 'sorprendido':
      return <ellipse cx={0} cy={27} rx={6} ry={7.5} fill="#3a1414" stroke={INK} strokeWidth={2.4} />;
    case 'pensativo':
      return <path d="M -5 27 Q 2 25 9 24" fill="none" stroke={INK} strokeWidth={SW} strokeLinecap="round" />;
    default:
      return <path d="M -9 23 Q 0 30 9 23" fill="none" stroke={INK} strokeWidth={SW} strokeLinecap="round" />;
  }
}

function FaceExtras({ e, look }: { e: Expression; look: Look }) {
  return (
    <g>
      {(look.blush || e === 'feliz' || e === 'celebrando') && (
        <g fill="#e07f7f" opacity={look.blush ? 0.45 : 0.3}>
          <ellipse cx={-28} cy={16} rx={7} ry={4} />
          <ellipse cx={28} cy={16} rx={7} ry={4} />
        </g>
      )}
      {e === 'asustado' && (
        <g>
          <path d="M 38 -18 Q 44 -8 38 -4 Q 32 -8 38 -18 Z" fill="#9fd0e6" stroke={INK} strokeWidth={1.8} />
          <path d="M -36 40 L -30 34 M -40 30 L -34 28" stroke={INK} strokeWidth={2} strokeLinecap="round" />
        </g>
      )}
      {e === 'triste' && <path d="M -20 12 Q -24 22 -20 26 Q -16 22 -20 12 Z" fill="#9fd0e6" stroke={INK} strokeWidth={1.6} />}
      {e === 'sorprendido' && (
        <g stroke={INK} strokeWidth={2.4} strokeLinecap="round">
          <path d="M -48 -40 L -42 -32" />
          <path d="M 48 -40 L 42 -32" />
          <path d="M 0 -66 L 0 -58" />
        </g>
      )}
    </g>
  );
}

// ── Cuerpo y brazos ──────────────────────────────────────────
interface BodyStyle {
  shirt: string;
  shirtShade: string;
  shoulder: number; // semiancho de hombros
  arm: number; // grosor del brazo
}

const BODIES: Record<CharacterId, BodyStyle> = {
  roberto: { shirt: '#2c3a52', shirtShade: '#1f2a3c', shoulder: 66, arm: 21 },
  natalia: { shirt: '#3d3536', shirtShade: '#2b2526', shoulder: 46, arm: 15 },
  sergio: { shirt: '#3a3f47', shirtShade: '#2a2e34', shoulder: 50, arm: 16 },
  nybu: { shirt: '#e3c0cf', shirtShade: '#c9a1b3', shoulder: 44, arm: 14 },
  eric: { shirt: '#6a4f3a', shirtShade: '#4f3a2a', shoulder: 54, arm: 17 },
};

type ArmPose = 'down' | 'up' | 'hold' | 'chin' | 'cover';

function armPoseFor(e: Expression, id: CharacterId): ArmPose {
  if (e === 'celebrando') return 'up';
  if (e === 'pensativo') return 'chin';
  if (e === 'asustado' && id !== 'roberto') return 'cover';
  if (id === 'natalia' || id === 'eric') return 'hold';
  return 'down';
}

function Arm({ side, pose, b, skin }: { side: -1 | 1; pose: ArmPose; b: BodyStyle; skin: string }) {
  // `skin` es el color de la mano (piel o guante)
  const sx = side * (b.shoulder - b.arm * 0.4);
  const sy = 172;
  let d: string;
  let hand: [number, number];
  switch (pose) {
    case 'up':
      d = `M ${sx} ${sy} L ${sx + side * 26} ${sy - 62}`;
      hand = [sx + side * 28, sy - 70];
      break;
    case 'hold':
      d = `M ${sx} ${sy} Q ${sx + side * 6} ${sy + 34} ${side * 18} ${sy + 42}`;
      hand = [side * 16, sy + 42];
      break;
    case 'chin':
      if (side === 1) {
        d = `M ${sx} ${sy} Q ${sx + 14} ${sy + 34} ${14} ${sy - 18}`;
        hand = [12, sy - 24];
      } else {
        d = `M ${sx} ${sy} Q ${sx - 8} ${sy + 36} ${side * 10} ${sy + 46}`;
        hand = [side * 12, sy + 46];
      }
      break;
    case 'cover':
      d = `M ${sx} ${sy} Q ${sx + side * 4} ${sy + 20} ${side * 22} ${sy - 30}`;
      hand = [side * 22, sy - 36];
      break;
    default:
      d = `M ${sx} ${sy} Q ${sx + side * 10} ${sy + 34} ${sx + side * 6} ${sy + 62}`;
      hand = [sx + side * 6, sy + 66];
  }
  return (
    <g>
      <path d={d} stroke={INK} strokeWidth={b.arm + SW * 2} strokeLinecap="round" fill="none" />
      <path d={d} stroke={b.shirt} strokeWidth={b.arm} strokeLinecap="round" fill="none" />
      <circle cx={hand[0]} cy={hand[1]} r={b.arm * 0.55 + 2} fill={skin} stroke={INK} strokeWidth={SW} />
    </g>
  );
}

function Torso({ b, neck }: { b: BodyStyle; neck: string }) {
  const w = b.shoulder;
  const d = `M ${-w} 182 Q ${-w} 160 ${-w * 0.55} 156 L ${w * 0.55} 156 Q ${w} 160 ${w} 182 L ${w * 0.92} 262 L ${-w * 0.92} 262 Z`;
  return (
    <g>
      <rect x={-12} y={136} width={24} height={26} fill={neck} stroke={INK} strokeWidth={SW} />
      <path d={d} fill={b.shirt} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <path d={`M ${-w * 0.92} 228 L ${w * 0.92} 228 L ${w * 0.92} 262 L ${-w * 0.92} 262 Z`} fill={b.shirtShade} opacity={0.5} />
    </g>
  );
}

// ── Detalles de cada personaje ───────────────────────────────
function RobertoParts({ layer }: { layer: 'back' | 'front' | 'body' }) {
  if (layer === 'body')
    return (
      <g>
        {/* cuello de camisa */}
        <path d="M -24 156 L 0 178 L 24 156 L 14 152 L 0 166 L -14 152 Z" fill="#3c4d6b" stroke={INK} strokeWidth={2.6} />
        {/* línea de botones y bolsillos */}
        <path d="M 0 178 L 0 260" stroke={INK} strokeWidth={2} />
        <rect x={-46} y={190} width={28} height={20} rx={3} fill="#33435f" stroke={INK} strokeWidth={2.2} />
        <rect x={18} y={190} width={28} height={20} rx={3} fill="#33435f" stroke={INK} strokeWidth={2.2} />
        {/* placa */}
        <path d="M -32 178 L -27 186 L -18 187 L -25 193 L -23 202 L -32 197 L -41 202 L -39 193 L -46 187 L -37 186 Z" fill="#d8b24a" stroke={INK} strokeWidth={2} />
        {/* emisora al hombro */}
        <rect x={34} y={160} width={14} height={22} rx={3} fill="#1a1a1a" stroke={INK} strokeWidth={2} />
        <path d="M 44 160 L 44 148" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        {/* hombreras */}
        <path d="M -64 168 L -36 160" stroke="#d8b24a" strokeWidth={3} />
        <path d="M 64 168 L 36 160" stroke="#d8b24a" strokeWidth={3} />
      </g>
    );
  if (layer === 'front')
    return (
      <g>
        {/* pelo rapado */}
        <path d="M -46 -12 C -48 -50 -20 -56 0 -56 C 20 -56 48 -50 46 -12 C 40 -30 30 -36 0 -38 C -30 -36 -40 -30 -46 -12 Z" fill="#2b211c" stroke={INK} strokeWidth={SW} />
        {/* barba de tres días */}
        <path d="M -40 14 C -36 40 -20 50 0 50 C 20 50 36 40 40 14 C 30 34 16 38 0 38 C -16 38 -30 34 -40 14 Z" fill="#2b211c" opacity={0.28} />
        {/* cicatriz */}
        <path d="M 28 -6 L 34 6" stroke="#8d5b48" strokeWidth={2} strokeLinecap="round" />
      </g>
    );
  return null;
}

function NataliaParts({ layer }: { layer: 'back' | 'front' | 'body' }) {
  const curls = (pts: Array<[number, number, number]>, color: string) =>
    pts.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={color} stroke={INK} strokeWidth={2.6} />);
  if (layer === 'back')
    return (
      <g>
        {curls(
          [
            [-52, 10, 16], [-56, 34, 15], [-48, 56, 14], [52, 10, 16], [56, 34, 15], [48, 56, 14],
            [-46, -20, 18], [46, -20, 18], [-30, -44, 19], [30, -44, 19], [0, -54, 20], [-58, -2, 13], [58, -2, 13],
          ],
          '#3b2419',
        )}
      </g>
    );
  if (layer === 'front')
    return (
      <g>
        {curls(
          [
            [-30, -36, 13], [-12, -44, 13], [8, -44, 13], [26, -38, 13], [-40, -20, 11], [40, -22, 11],
          ],
          '#4a2d1f',
        )}
        <path d="M -24 -40 q 4 6 0 10 M 14 -46 q 4 6 0 10" stroke="#6b4633" strokeWidth={2} fill="none" />
      </g>
    );
  return (
    <g>
      {/* camiseta con estampado de mando */}
      <path d="M -16 156 Q 0 168 16 156" fill="none" stroke={INK} strokeWidth={2.4} />
      <g transform="translate(-14 230)" opacity={0.8}>
        <rect width={28} height={14} rx={7} fill="#5a4f50" />
        <circle cx={7} cy={7} r={2.5} fill="#ece6d9" />
        <circle cx={21} cy={7} r={2.5} fill="#ece6d9" />
      </g>
    </g>
  );
}

function Console({ x, y, rot = 0 }: { x: number; y: number; rot?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-34} y={-14} width={14} height={28} rx={6} fill="#d0453b" stroke={INK} strokeWidth={2.4} />
      <rect x={20} y={-14} width={14} height={28} rx={6} fill="#3b8fd0" stroke={INK} strokeWidth={2.4} />
      <rect x={-22} y={-14} width={44} height={28} rx={3} fill="#232323" stroke={INK} strokeWidth={2.4} />
      <rect x={-18} y={-10} width={36} height={20} fill="#7fa7a0" />
      <path d="M -18 6 L -8 -2 L 0 4 L 10 -6 L 18 0 L 18 10 L -18 10 Z" fill="#c8312f" opacity={0.7} />
      <circle cx={-27} cy={-5} r={2.4} fill={INK} />
      <circle cx={27} cy={5} r={2.4} fill={INK} />
    </g>
  );
}

function SergioParts({ layer }: { layer: 'back' | 'front' | 'body' }) {
  if (layer === 'front')
    return (
      <g>
        {/* pelo con raya */}
        <path d="M -46 -6 C -50 -46 -24 -60 4 -58 C 34 -56 50 -40 46 -6 C 42 -26 30 -34 14 -34 C 6 -28 -6 -26 -20 -30 C -32 -30 -42 -22 -46 -6 Z" fill="#251a14" stroke={INK} strokeWidth={SW} />
        <path d="M 14 -34 C 18 -42 26 -46 34 -44" stroke="#4a3528" strokeWidth={2} fill="none" />
        <SergioGlasses />
      </g>
    );
  if (layer === 'body')
    return (
      <g>
        {/* capucha y cordones */}
        <path d="M -36 158 Q 0 186 36 158 Q 30 150 0 152 Q -30 150 -36 158 Z" fill="#2f333a" stroke={INK} strokeWidth={2.6} />
        <path d="M -10 170 L -12 204 M 10 170 L 12 204" stroke="#ece6d9" strokeWidth={2.4} strokeLinecap="round" />
        {/* bolsillo canguro */}
        <path d="M -30 232 L -22 212 L 22 212 L 30 232 Z" fill="#33373e" stroke={INK} strokeWidth={2.2} />
        {/* etiqueta de código */}
        <text x={20} y={196} fontFamily="monospace" fontSize={13} fill="#7fa7a0" fontWeight={700}>{'</>'}</text>
      </g>
    );
  return null;
}

function NybuParts({ layer }: { layer: 'back' | 'front' | 'body' }) {
  if (layer === 'back')
    return (
      <g>
        {/* moño */}
        <circle cx={0} cy={-62} r={22} fill="#1e1715" stroke={INK} strokeWidth={SW} />
        <path d="M -12 -70 Q 0 -78 12 -70" stroke="#3a2e2a" strokeWidth={2.2} fill="none" />
        <path d="M -14 -46 Q 0 -40 14 -46" stroke="#c48aa6" strokeWidth={5} strokeLinecap="round" fill="none" />
      </g>
    );
  if (layer === 'front')
    return (
      <g>
        <path d="M -44 0 C -48 -44 -20 -52 0 -52 C 20 -52 48 -44 44 0 C 40 -18 34 -26 22 -28 C 18 -18 6 -14 0 -22 C -6 -14 -18 -18 -22 -28 C -34 -26 -40 -18 -44 0 Z" fill="#1e1715" stroke={INK} strokeWidth={SW} />
        <path d="M -30 -30 q 2 -8 8 -12" stroke="#3a2e2a" strokeWidth={2} fill="none" />
      </g>
    );
  return (
    <g>
      {/* jersey con cuello redondo y corazón */}
      <path d="M -18 156 Q 0 170 18 156" fill="none" stroke={INK} strokeWidth={2.6} />
      <path d="M 0 214 C -10 204 -18 214 0 226 C 18 214 10 204 0 214 Z" fill="#c8312f" opacity={0.75} />
      <path d="M -40 246 L 40 246" stroke="#c9a1b3" strokeWidth={4} />
    </g>
  );
}

function EricParts({ layer }: { layer: 'back' | 'front' | 'body' }) {
  if (layer === 'front')
    return (
      <g>
        {/* canas en las patillas */}
        <path d="M -46 -8 C -48 6 -44 14 -40 20 L -38 -6 Z" fill="#b3ada6" stroke={INK} strokeWidth={2.2} />
        <path d="M 46 -8 C 48 6 44 14 40 20 L 38 -6 Z" fill="#b3ada6" stroke={INK} strokeWidth={2.2} />
        {/* barba canosa */}
        <path d="M -38 16 C -34 42 -18 52 0 52 C 18 52 34 42 38 16 C 28 36 16 40 0 40 C -16 40 -28 36 -38 16 Z" fill="#9b958e" opacity={0.55} />
        {/* gorra */}
        <path d="M -48 -10 C -50 -52 -22 -62 0 -62 C 24 -62 50 -52 48 -10 Z" fill="#3b3a3d" stroke={INK} strokeWidth={SW} />
        <path d="M -48 -12 C -20 -20 40 -22 74 -10 C 74 -2 60 -2 46 -6 C 20 -10 -20 -6 -48 -6 Z" fill="#2a292c" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <rect x={-14} y={-48} width={24} height={14} rx={3} fill="#8e1b1b" stroke={INK} strokeWidth={2} />
        <circle cx={0} cy={-62} r={4} fill="#2a292c" stroke={INK} strokeWidth={2} />
      </g>
    );
  if (layer === 'body')
    return (
      <g>
        {/* camisa de cuadros */}
        <g stroke="#3e2c20" strokeWidth={3} opacity={0.55}>
          <path d="M -30 160 L -30 260 M 0 160 L 0 260 M 30 160 L 30 260" />
          <path d="M -54 190 L 54 190 M -54 222 L 54 222 M -54 252 L 54 252" />
        </g>
        <path d="M -20 156 L 0 176 L 20 156" fill="#7d604a" stroke={INK} strokeWidth={2.6} />
      </g>
    );
  return null;
}

function Bottle({ x, y, rot = 0 }: { x: number; y: number; rot?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d="M -5 -36 Q 0 -46 5 -36 L 5 -30 L -5 -30 Z" fill="#e9c39a" stroke={INK} strokeWidth={2} />
      <rect x={-10} y={-31} width={20} height={8} rx={2} fill="#6fa7d6" stroke={INK} strokeWidth={2} />
      <rect x={-10} y={-23} width={20} height={36} rx={5} fill="rgba(240,240,240,0.85)" stroke={INK} strokeWidth={2.4} />
      <rect x={-8} y={-6} width={16} height={17} rx={3} fill="#f4eedc" />
      <path d="M -4 -16 L 4 -16 M -4 -10 L 4 -10" stroke="#9fb8cc" strokeWidth={1.6} />
    </g>
  );
}

const PARTS: Record<CharacterId, (p: { layer: 'back' | 'front' | 'body' }) => ReactNode> = {
  roberto: RobertoParts,
  natalia: NataliaParts,
  sergio: SergioParts,
  nybu: NybuParts,
  eric: EricParts,
};

const HAIR_BROW: Record<CharacterId, string> = {
  roberto: '#2b211c',
  natalia: '#3b2419',
  sergio: '#251a14',
  nybu: '#1e1715',
  eric: '#8d8780',
};

const EXPRESSION_LABEL: Record<Expression, string> = {
  normal: 'tranquilo',
  feliz: 'contento',
  triste: 'triste',
  asustado: 'asustado',
  sorprendido: 'sorprendido',
  pensativo: 'pensativo',
  celebrando: 'celebrando',
};

function accessibleName(id: CharacterId, skin: string, e: Expression): string {
  const info = SKINS.find((s) => s.character === id && s.id === skin);
  const skinPart = info && skin !== 'clasico' ? ` con el aspecto ${info.name}` : '';
  return `${id.toUpperCase()}${skinPart} (${EXPRESSION_LABEL[e]})`;
}

export interface CharacterProps {
  id: CharacterId;
  expression?: Expression;
  size?: number;
  className?: string;
  title?: string;
  animate?: boolean;
  /** Aspecto a dibujar. Si se omite, el que el jugador tenga equipado. */
  skin?: string;
}

export const Character = memo(function Character({ id, expression = 'normal', size = 200, className = '', title, animate = true, skin }: CharacterProps) {
  const equipped = useProfile().skins?.[id];
  const skinId = skin ?? equipped ?? 'clasico';
  const art = SKIN_ART[`${id}:${skinId}`];
  const look: Look = { ...LOOKS[id], ...art?.look };
  const body: BodyStyle = { ...BODIES[id], ...art?.body };
  const hand = art?.hands ?? look.skin;
  const pose = armPoseFor(expression, id);
  const BaseParts = PARTS[id];
  const hidden = new Set(art?.hide ?? []);
  const parts = (layer: 'back' | 'front' | 'body') => (
    <>
      {!hidden.has(layer) && <BaseParts layer={layer} />}
      {art?.draw?.(layer, pose)}
    </>
  );
  const headY = 92;
  const scale = id === 'nybu' ? 0.94 : 1;

  return (
    <svg
      viewBox="-100 -20 200 285"
      width={size}
      height={size * 1.425}
      className={`character ch-${id} skin-${skinId} expr-${expression} ${animate ? 'is-animated' : ''} ${className}`}
      role="img"
      aria-label={title ?? accessibleName(id, skinId, expression)}
    >
      <g transform={`translate(0 ${id === 'nybu' ? 10 : 0}) scale(${scale})`}>
        <ellipse cx={0} cy={262} rx={body.shoulder + 10} ry={8} fill="rgba(0,0,0,0.45)" />
        {art?.draw?.('under', pose)}
        {/* brazos traseros (cuando no tapan el cuerpo) */}
        {pose !== 'hold' && pose !== 'cover' && <Arm side={-1} pose={pose} b={body} skin={hand} />}
        {pose !== 'hold' && pose !== 'cover' && pose !== 'chin' && <Arm side={1} pose={pose} b={body} skin={hand} />}
        <Torso b={body} neck={look.skinShade} />
        {parts('body')}
        <g className="char-head" transform={`translate(0 ${headY})`}>
          {parts('back')}
          {/* orejas */}
          <ellipse cx={-look.headRx + 1} cy={6} rx={8} ry={11} fill={look.skin} stroke={INK} strokeWidth={SW} />
          <ellipse cx={look.headRx - 1} cy={6} rx={8} ry={11} fill={look.skin} stroke={INK} strokeWidth={SW} />
          <path d={headPath(look)} fill={look.skin} stroke={INK} strokeWidth={SW} />
          <path d={`M ${-look.headRx + 6} 18 Q 0 ${look.headRy + 8} ${look.headRx - 6} 18 Q 0 ${look.headRy - 2} ${-look.headRx + 6} 18`} fill={look.skinShade} opacity={0.35} />
          <FaceExtras e={expression} look={look} />
          <Eyes e={expression} s={look.eyeScale} />
          <Brows e={expression} color={HAIR_BROW[id]} />
          <path d="M -2 10 Q 2 16 -1 18" stroke={look.skinShade} strokeWidth={2.4} fill="none" strokeLinecap="round" />
          <Mouth e={expression} />
          {parts('front')}
        </g>
        {/* brazos delanteros y objetos */}
        {pose === 'chin' && <Arm side={1} pose="chin" b={body} skin={hand} />}
        {(pose === 'hold' || pose === 'cover') && (
          <>
            <Arm side={-1} pose={pose} b={body} skin={hand} />
            <Arm side={1} pose={pose} b={body} skin={hand} />
          </>
        )}
        {id === 'natalia' && !art?.hideProp && (pose === 'up' ? <Console x={-56} y={92} rot={-18} /> : pose === 'hold' ? <Console x={0} y={212} /> : null)}
        {id === 'eric' && !art?.hideProp && (pose === 'up' ? <Bottle x={58} y={112} rot={14} /> : pose === 'hold' ? <Bottle x={22} y={208} rot={8} /> : <Bottle x={58} y={236} rot={0} />)}
        {art?.draw?.('over', pose)}
        {expression === 'celebrando' && (
          <g className="confetti">
            {['#c8312f', '#d9c9a3', '#7fa7a0', '#a58bd1', '#ece6d9'].map((c, i) => (
              <rect key={i} x={-80 + i * 38} y={-6 + (i % 2) * 18} width={7} height={11} fill={c} transform={`rotate(${i * 37} ${-80 + i * 38} ${(i % 2) * 18})`} />
            ))}
          </g>
        )}
      </g>
    </svg>
  );
});
