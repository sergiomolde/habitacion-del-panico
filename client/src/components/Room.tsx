import { memo, type ReactNode } from 'react';
import { PHASES_BY_EDITION, type SceneSet } from '@hdp/shared';
import { CLASICA_SCENES, DIBUJOS_SCENES } from './scenes';
import { useProfile } from '../lib/profile';

// ─────────────────────────────────────────────────────────────
// LA HABITACIÓN · siete estancias ilustradas en SVG, cada vez más
// perturbadoras. Guiños (sin copiar fotogramas ni logotipos):
//   2 · pasillo de hotel con moqueta geométrica y la puerta 237
//   3 · sótano con bombilla que oscila
//   4 · sala de interrogatorios con espejo, grabadora, cadenas y cámara «REC»
//   5 · casa encantada con mecedora, retratos y un pozo tras la ventana
//   6 · pesadilla: sala de calderas, globo rojo, puertas flotantes
//   7 · la habitación del pánico: puerta acorazada, monitores y la placa A113
// ─────────────────────────────────────────────────────────────

const W = 1600;
const H = 900;

interface SceneProps {
  onSecret?: (id: string) => void;
}

function Floorboards({ y, color, line }: { y: number; color: string; line: string }) {
  const lines: ReactNode[] = [];
  for (let i = -12; i <= 12; i++) {
    lines.push(<line key={i} x1={800 + i * 22} y1={y} x2={800 + i * 170} y2={H} stroke={line} strokeWidth={2} />);
  }
  return (
    <g>
      <rect x={0} y={y} width={W} height={H - y} fill={color} />
      {lines}
    </g>
  );
}

// 1 ── LA HABITACIÓN ──────────────────────────────────────────
function SceneRoom() {
  return (
    <g>
      <defs>
        <pattern id="wallpaper" width="60" height="60" patternUnits="userSpaceOnUse">
          <rect width="60" height="60" fill="#2b2523" />
          <path d="M30 6 C38 18 38 22 30 30 C22 22 22 18 30 6 Z M0 36 C8 48 8 52 0 60 M60 36 C52 48 52 52 60 60" fill="#332b28" />
        </pattern>
        <radialGradient id="lampGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f0c27a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f0c27a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="moonlight" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#9fb6c9" stopOpacity="0.28" />
          <stop offset="1" stopColor="#9fb6c9" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#wallpaper)" />
      <rect x={0} y={600} width={W} height={20} fill="#1c1716" />
      <Floorboards y={620} color="#1a1412" line="#120e0d" />
      {/* ventana con luna */}
      <g>
        <rect x={150} y={170} width={260} height={300} fill="#141c26" stroke="#0e0b0a" strokeWidth={14} />
        <circle cx={320} cy={250} r={36} fill="#cfd8de" opacity={0.85} />
        <path d="M150 300 Q 230 280 300 320 T 410 300" stroke="#0e1218" strokeWidth={16} fill="none" opacity={0.6} className="drift-slow" />
        <path d="M280 170 L280 470 M150 320 L410 320" stroke="#0e0b0a" strokeWidth={10} />
        <path d="M130 150 Q 160 330 140 500 L 190 500 Q 175 320 200 150 Z" fill="#3a1f1f" className="sway" />
        <path d="M430 150 Q 400 330 420 500 L 370 500 Q 385 320 360 150 Z" fill="#3a1f1f" className="sway delay" />
        <polygon points="150,470 410,470 560,900 0,900" fill="url(#moonlight)" />
      </g>
      {/* puerta del fondo entreabierta */}
      <g>
        <rect x={720} y={250} width={190} height={370} fill="#17110f" stroke="#0b0807" strokeWidth={10} />
        <rect x={732} y={262} width={150} height={358} fill="#2e2320" />
        <rect x={882} y={262} width={16} height={358} fill="#e9d6a3" opacity={0.18} className="flicker-soft" />
        <circle cx={862} cy={440} r={7} fill="#8a7356" />
      </g>
      {/* cuadro torcido */}
      <g transform="rotate(-6 1060 300)">
        <rect x={990} y={230} width={140} height={110} fill="#1a1412" stroke="#5a4535" strokeWidth={8} />
        <path d="M1010 320 L1050 270 L1080 300 L1110 260 L1110 320 Z" fill="#3a332e" />
      </g>
      {/* cómoda con televisor de tubo */}
      <g>
        <rect x={1140} y={470} width={300} height={150} fill="#2d2420" stroke="#0e0b0a" strokeWidth={6} />
        <rect x={1160} y={500} width={260} height={40} fill="#251e1a" />
        <rect x={1160} y={555} width={260} height={40} fill="#251e1a" />
        <rect x={1190} y={340} width={200} height={140} rx={16} fill="#1b1817" stroke="#0e0b0a" strokeWidth={6} />
        <rect x={1210} y={358} width={140} height={104} rx={18} fill="#2c3236" className="tv-glow" />
        <circle cx={1370} cy={380} r={6} fill="#555" />
        <circle cx={1370} cy={404} r={6} fill="#555" />
        <path d="M1240 340 L1210 290 M1340 340 L1370 290" stroke="#0e0b0a" strokeWidth={4} />
      </g>
      {/* lámpara de mesa */}
      <g className="flicker-soft">
        <circle cx={560} cy={480} r={220} fill="url(#lampGlow)" />
        <rect x={545} y={500} width={30} height={120} fill="#1f1816" />
        <path d="M500 500 L620 500 L590 430 L530 430 Z" fill="#c9a26a" stroke="#0e0b0a" strokeWidth={5} />
        <rect x={480} y={600} width={160} height={20} fill="#2d2420" />
      </g>
      {/* osito en el suelo */}
      <g transform="translate(980 690) rotate(14)">
        <circle cx={0} cy={0} r={34} fill="#4a3a2e" />
        <circle cx={0} cy={-46} r={24} fill="#4a3a2e" />
        <circle cx={-18} cy={-64} r={9} fill="#4a3a2e" />
        <circle cx={18} cy={-64} r={9} fill="#4a3a2e" />
        <circle cx={-8} cy={-48} r={3} fill="#0e0b0a" />
        <path d="M4 -50 L12 -44 M12 -50 L4 -44" stroke="#0e0b0a" strokeWidth={2} />
      </g>
    </g>
  );
}

// 2 ── EL HOTEL ───────────────────────────────────────────────
/** Objeto secreto del escenario: se activa con clic, Intro o Espacio. */
function secretProps(fn: () => void, label: string) {
  return {
    role: 'button',
    tabIndex: 0,
    'aria-label': label,
    onClick: fn,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fn();
      }
    },
  } as const;
}

function SceneHotel({ onSecret }: SceneProps) {
  const vx = 800;
  const vy = 420;
  const doors = [
    { side: -1, t: 0.25, n: '235' },
    { side: 1, t: 0.25, n: '236' },
    { side: -1, t: 0.55, n: '237', secret: true },
    { side: 1, t: 0.6, n: '238' },
  ];
  return (
    <g>
      <defs>
        <pattern id="carpet" width="90" height="60" patternUnits="userSpaceOnUse">
          <rect width="90" height="60" fill="#4a2418" />
          <path d="M45 4 L82 30 L45 56 L8 30 Z" fill="#6b3020" stroke="#a8742e" strokeWidth={5} />
          <path d="M45 18 L62 30 L45 42 L28 30 Z" fill="#2c140c" />
          <circle cx={45} cy={30} r={4} fill="#a8742e" />
          <path d="M0 0 L8 6 M90 0 L82 6 M0 60 L8 54 M90 60 L82 54" stroke="#a8742e" strokeWidth={4} />
        </pattern>
        <linearGradient id="hallFade" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.7" />
          <stop offset="0.4" stopColor="#000" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="sconce" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffcf73" stopOpacity="0.7" />
          <stop offset="1" stopColor="#ffcf73" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="#3a2b1d" />
      {/* techo */}
      <polygon points={`0,0 ${W},0 ${vx + 90},${vy - 70} ${vx - 90},${vy - 70}`} fill="#2a2015" />
      {/* paredes */}
      <polygon points={`0,0 ${vx - 90},${vy - 70} ${vx - 90},${vy + 70} 0,${H}`} fill="#6b5233" />
      <polygon points={`${W},0 ${vx + 90},${vy - 70} ${vx + 90},${vy + 70} ${W},${H}`} fill="#5e4a2e" />
      {/* zócalo */}
      <polygon points={`0,${H - 120} ${vx - 90},${vy + 55} ${vx - 90},${vy + 70} 0,${H}`} fill="#3a2716" />
      <polygon points={`${W},${H - 120} ${vx + 90},${vy + 55} ${vx + 90},${vy + 70} ${W},${H}`} fill="#33220f" />
      {/* moqueta */}
      <polygon points={`0,${H} ${vx - 90},${vy + 70} ${vx + 90},${vy + 70} ${W},${H}`} fill="url(#carpet)" />
      {/* fondo del pasillo */}
      <rect x={vx - 90} y={vy - 70} width={180} height={140} fill="#120d08" />
      <g className="apparition">
        <rect x={vx - 30} y={vy - 20} width={22} height={70} rx={8} fill="#8ea1b5" opacity={0.35} />
        <rect x={vx + 8} y={vy - 20} width={22} height={70} rx={8} fill="#8ea1b5" opacity={0.35} />
      </g>
      {/* puertas */}
      {doors.map((d) => {
        const xNear = d.side < 0 ? 0 : W;
        const xFar = d.side < 0 ? vx - 90 : vx + 90;
        const x1 = xNear + (xFar - xNear) * d.t;
        const x2 = xNear + (xFar - xNear) * (d.t + 0.12);
        const topY = (x: number) => (d.side < 0 ? (x / (vx - 90)) * (vy - 70) * 0.55 + 140 * (1 - x / (vx - 90)) : ((W - x) / (W - vx - 90)) * (vy - 70) * 0.55 + 140 * (1 - (W - x) / (W - vx - 90)));
        const botY = (x: number) => (d.side < 0 ? H - 120 - (x / (vx - 90)) * (H - 120 - vy - 55) : H - 120 - ((W - x) / (W - vx - 90)) * (H - 120 - vy - 55));
        const pts = `${x1},${topY(x1) + 60} ${x2},${topY(x2) + 60} ${x2},${botY(x2)} ${x1},${botY(x1)}`;
        const mid = (x1 + x2) / 2;
        return (
          <g key={d.n} className={d.secret ? 'secret-door' : undefined} {...(d.secret ? secretProps(() => onSecret?.('room237'), 'Puerta 237') : { 'aria-hidden': true })}>
            <polygon points={pts} fill={d.secret ? '#3b2315' : '#4a301c'} stroke="#20140a" strokeWidth={6} />
            <text x={mid} y={(topY(mid) + botY(mid)) / 2 - 30} fill="#d8b24a" fontFamily="Anton, sans-serif" fontSize={(x2 - x1) * 0.28} textAnchor="middle">
              {d.n}
            </text>
            {d.secret && <polygon points={pts} fill="#ffd27a" opacity={0.0} className="door-light" />}
          </g>
        );
      })}
      {/* apliques */}
      {[160, 420, 1180, 1440].map((x) => (
        <g key={x} className="flicker-soft">
          <circle cx={x} cy={x < 800 ? 200 + (x / 800) * 120 : 200 + ((W - x) / 800) * 120} r={110} fill="url(#sconce)" />
        </g>
      ))}
      <rect width={W} height={H} fill="url(#hallFade)" />
      {/* triciclo abandonado */}
      <g transform="translate(1040 760) scale(1.1)" opacity={0.85}>
        <circle cx={0} cy={0} r={34} fill="none" stroke="#1a1a1a" strokeWidth={8} />
        <circle cx={90} cy={14} r={20} fill="none" stroke="#1a1a1a" strokeWidth={7} />
        <path d="M0 0 L60 -40 L90 14 M60 -40 L40 -70 M30 -74 L56 -66" stroke="#8e1b1b" strokeWidth={8} strokeLinecap="round" fill="none" />
      </g>
    </g>
  );
}

// 3 ── EL SÓTANO ──────────────────────────────────────────────
function SceneBasement() {
  return (
    <g>
      <defs>
        <pattern id="brick" width="80" height="40" patternUnits="userSpaceOnUse">
          <rect width="80" height="40" fill="#241b18" />
          <path d="M0 0 H80 M0 20 H80 M20 0 V20 M60 20 V40" stroke="#130e0c" strokeWidth={4} />
        </pattern>
        <radialGradient id="bulb" cx="0.5" cy="0.2" r="0.8">
          <stop offset="0" stopColor="#ffe3a3" stopOpacity="0.5" />
          <stop offset="0.6" stopColor="#ffe3a3" stopOpacity="0.06" />
          <stop offset="1" stopColor="#ffe3a3" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#brick)" />
      <rect x={0} y={660} width={W} height={240} fill="#151110" />
      {/* escaleras */}
      <g>
        {Array.from({ length: 8 }, (_, i) => (
          <rect key={i} x={40 + i * 40} y={300 + i * 45} width={180} height={18} fill="#2f2420" stroke="#0e0a09" strokeWidth={4} />
        ))}
        <path d="M30 280 L360 640" stroke="#0e0a09" strokeWidth={10} />
      </g>
      {/* tuberías */}
      <path d="M0 120 H1600 M1300 120 V660 M1240 120 V500 H1600" stroke="#3a3330" strokeWidth={22} fill="none" />
      <path d="M0 120 H1600 M1300 120 V660 M1240 120 V500 H1600" stroke="#4d4541" strokeWidth={6} fill="none" />
      {/* estanterías con tarros */}
      <g>
        {[420, 520].map((y) => (
          <rect key={y} x={880} y={y} width={300} height={12} fill="#3a2a20" />
        ))}
        {[900, 960, 1020, 1090, 1140].map((x, i) => (
          <rect key={x} x={x} y={i % 2 ? 470 : 380} width={34} height={i % 2 ? 50 : 40} rx={6} fill={['#4e5a3a', '#6a2a22', '#3a4a52', '#5a4a2a', '#4a2a3a'][i]} opacity={0.85} />
        ))}
      </g>
      {/* caldera */}
      <g>
        <rect x={1360} y={360} width={170} height={300} rx={20} fill="#2a2523" stroke="#0e0a09" strokeWidth={6} />
        <rect x={1400} y={540} width={90} height={60} rx={6} fill="#120c0a" />
        <rect x={1410} y={552} width={70} height={36} fill="#ff6a2a" opacity={0.35} className="ember" />
      </g>
      {/* bombilla oscilante */}
      <g className="swing" style={{ transformOrigin: '700px 0px' }}>
        <line x1={700} y1={0} x2={700} y2={300} stroke="#111" strokeWidth={4} />
        <polygon points="700,300 340,900 1060,900" fill="url(#bulb)" className="flicker" />
        <circle cx={700} cy={318} r={18} fill="#ffe9b0" className="flicker" />
      </g>
      {/* ojos en la oscuridad */}
      <g className="eyes-blink">
        <ellipse cx={1560} cy={720} rx={8} ry={5} fill="#d6c97a" />
        <ellipse cx={1585} cy={722} rx={8} ry={5} fill="#d6c97a" />
      </g>
      <rect width={W} height={H} fill="#000" opacity={0.25} />
    </g>
  );
}

// 4 ── LA SALA DE INTERROGATORIOS ─────────────────────────────
function SceneInterrogation() {
  return (
    <g>
      <defs>
        <pattern id="tiles" width="50" height="50" patternUnits="userSpaceOnUse">
          <rect width="50" height="50" fill="#56604f" />
          <path d="M0 0 H50 V50" stroke="#2c3329" strokeWidth={3} fill="none" />
          <circle cx={36} cy={30} r={5} fill="#3e2a1e" opacity={0.25} />
        </pattern>
        <radialGradient id="coldLight" cx="0.5" cy="0" r="1">
          <stop offset="0" stopColor="#d8f0e0" stopOpacity="0.45" />
          <stop offset="0.7" stopColor="#d8f0e0" stopOpacity="0.04" />
          <stop offset="1" stopColor="#d8f0e0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mirror" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#2a3236" />
          <stop offset="0.5" stopColor="#11171a" />
          <stop offset="1" stopColor="#1e2529" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="#3b4038" />
      <rect x={0} y={420} width={W} height={260} fill="url(#tiles)" />
      <rect x={0} y={680} width={W} height={220} fill="#22261f" />
      {/* espejo unidireccional */}
      <rect x={200} y={150} width={560} height={300} fill="url(#mirror)" stroke="#16191a" strokeWidth={14} />
      <g className="apparition">
        <ellipse cx={460} cy={300} rx={50} ry={60} fill="#7d8d94" opacity={0.18} />
        <rect x={400} y={350} width={120} height={100} rx={40} fill="#7d8d94" opacity={0.14} />
      </g>
      <path d="M240 170 L320 170 L230 260 Z" fill="#fff" opacity={0.05} />
      {/* reloj */}
      <g>
        <circle cx={1060} cy={200} r={52} fill="#d9d4c5" stroke="#16191a" strokeWidth={8} />
        <path d="M1060 200 L1060 164 M1060 200 L1086 212" stroke="#16191a" strokeWidth={6} strokeLinecap="round" className="clock-hand" style={{ transformOrigin: '1060px 200px' }} />
      </g>
      {/* cámara de seguridad REC */}
      <g>
        <rect x={1380} y={110} width={130} height={56} rx={8} fill="#1a1c1c" transform="rotate(18 1440 140)" />
        <circle cx={1488} cy={174} r={9} fill="#ff2a2a" className="rec-dot" />
        <text x={1398} y={226} fill="#ff4a4a" fontFamily="VT323, monospace" fontSize={34} className="rec-dot">● REC</text>
      </g>
      {/* lámpara y cono */}
      <line x1={820} y1={0} x2={820} y2={230} stroke="#0d0f0e" strokeWidth={5} />
      <path d="M770 230 L870 230 L850 200 L790 200 Z" fill="#2b302c" />
      <polygon points="790,230 850,230 1180,900 460,900" fill="url(#coldLight)" className="flicker-soft" />
      {/* mesa, sillas y grabadora */}
      <g>
        <rect x={540} y={600} width={560} height={26} fill="#5c625c" stroke="#16191a" strokeWidth={5} />
        <path d="M570 626 V820 M1070 626 V820" stroke="#3a3f3a" strokeWidth={14} />
        <rect x={760} y={556} width={140} height={46} rx={6} fill="#262626" stroke="#0d0d0d" strokeWidth={4} />
        <circle cx={800} cy={578} r={13} fill="#444" />
        <circle cx={860} cy={578} r={13} fill="#444" />
        <rect x={380} y={560} width={110} height={18} fill="#3a3f3a" />
        <path d="M390 578 V800 M480 578 V800 M380 560 V430" stroke="#3a3f3a" strokeWidth={10} />
      </g>
      {/* cadenas en el suelo */}
      <g fill="none" stroke="#6e5a44" strokeWidth={8}>
        {Array.from({ length: 9 }, (_, i) => (
          <ellipse key={i} cx={1180 + i * 34} cy={800 + Math.sin(i) * 10} rx={18} ry={10} transform={`rotate(${i % 2 ? 70 : 0} ${1180 + i * 34} ${800 + Math.sin(i) * 10})`} />
        ))}
      </g>
      {/* desagüe */}
      <circle cx={980} cy={820} r={22} fill="#111" stroke="#3a3f3a" strokeWidth={5} />
    </g>
  );
}

// 5 ── LA CASA MALDITA ────────────────────────────────────────
function SceneHaunted() {
  return (
    <g>
      <defs>
        <radialGradient id="chandelier" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffbe6a" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffbe6a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ghost" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#e7eef2" stopOpacity="0.5" />
          <stop offset="1" stopColor="#e7eef2" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="#1d1a22" />
      {/* friso de madera */}
      <rect x={0} y={520} width={W} height={130} fill="#2a1f1c" />
      {Array.from({ length: 16 }, (_, i) => (
        <rect key={i} x={i * 100 + 10} y={535} width={80} height={100} fill="none" stroke="#1a1311" strokeWidth={5} />
      ))}
      <rect x={0} y={650} width={W} height={250} fill="#17110f" />
      {/* ventana con pozo */}
      <g>
        <path d="M1180 140 Q 1280 70 1380 140 V 460 H 1180 Z" fill="#0c1420" stroke="#120d0b" strokeWidth={14} />
        <circle cx={1330} cy={190} r={28} fill="#d7dde0" opacity={0.75} />
        <path d="M1180 400 Q 1280 380 1380 410 V460 H1180 Z" fill="#0a0f0d" />
        <g opacity={0.9}>
          <rect x={1250} y={372} width={60} height={34} fill="#3b3e3c" />
          <path d="M1246 372 H1314" stroke="#565957" strokeWidth={6} />
        </g>
        <path d="M1280 140 V460 M1180 290 H1380" stroke="#120d0b" strokeWidth={8} />
      </g>
      {/* retratos */}
      {[
        [220, 180],
        [420, 150],
      ].map(([x, y], i) => (
        <g key={i}>
          <rect x={x} y={y} width={140} height={180} fill="#2b2420" stroke="#6b5434" strokeWidth={10} />
          <ellipse cx={x! + 70} cy={y! + 80} rx={34} ry={44} fill="#3e3530" />
          <rect x={x! + 30} y={y! + 120} width={80} height={60} rx={20} fill="#3e3530" />
          <g className="portrait-eyes">
            <circle cx={x! + 58} cy={y! + 76} r={4} fill="#e9e2d0" />
            <circle cx={x! + 82} cy={y! + 76} r={4} fill="#e9e2d0" />
          </g>
        </g>
      ))}
      {/* escalera */}
      <g>
        <polygon points="640,650 1000,250 1060,250 720,650" fill="#2a1f1c" />
        {Array.from({ length: 10 }, (_, i) => (
          <line key={i} x1={660 + i * 36} y1={630 - i * 40} x2={720 + i * 36} y2={630 - i * 40} stroke="#120d0b" strokeWidth={5} />
        ))}
        <path d="M640 600 L1000 200" stroke="#120d0b" strokeWidth={8} />
        {Array.from({ length: 8 }, (_, i) => (
          <line key={i} x1={660 + i * 42} y1={580 - i * 46} x2={660 + i * 42} y2={630 - i * 46} stroke="#120d0b" strokeWidth={4} />
        ))}
      </g>
      {/* lámpara de araña */}
      <g className="flicker">
        <circle cx={620} cy={140} r={240} fill="url(#chandelier)" />
        <line x1={620} y1={0} x2={620} y2={110} stroke="#0d0a09" strokeWidth={4} />
        <path d="M540 140 Q 620 190 700 140" stroke="#6b5434" strokeWidth={6} fill="none" />
        {[545, 580, 620, 660, 695].map((x) => (
          <rect key={x} x={x - 4} y={120} width={8} height={20} fill="#efe3c4" />
        ))}
      </g>
      {/* mecedora */}
      <g className="rocking" style={{ transformOrigin: '360px 800px' }}>
        <path d="M260 800 Q 360 840 460 800" stroke="#3a2a20" strokeWidth={10} fill="none" />
        <path d="M300 812 L300 700 L420 700 L420 812 M300 700 L290 560 M330 700 L320 560 M290 560 L330 560" stroke="#3a2a20" strokeWidth={10} fill="none" />
        <rect x={296} y={690} width={130} height={16} fill="#4a3628" />
      </g>
      {/* fantasma */}
      <g className="float-ghost">
        <path d="M1460 520 C 1420 520 1410 600 1410 660 L 1410 760 L 1430 740 L 1450 765 L 1470 740 L 1490 765 L 1510 740 L 1510 600 C 1510 560 1500 520 1460 520 Z" fill="url(#ghost)" />
        <ellipse cx={1445} cy={590} rx={6} ry={9} fill="#0b0a0c" opacity={0.6} />
        <ellipse cx={1475} cy={590} rx={6} ry={9} fill="#0b0a0c" opacity={0.6} />
      </g>
      <rect width={W} height={H} fill="#06040a" opacity={0.25} className="flicker-dark" />
    </g>
  );
}

// 6 ── LA PESADILLA ───────────────────────────────────────────
function SceneNightmare() {
  return (
    <g filter="url(#nightmareWarp)">
      <defs>
        <pattern id="checker" width="120" height="120" patternUnits="userSpaceOnUse" patternTransform="skewX(-28) rotate(4)">
          <rect width="120" height="120" fill="#141012" />
          <rect width="60" height="60" fill="#d8d0c0" opacity={0.12} />
          <rect x="60" y="60" width="60" height="60" fill="#d8d0c0" opacity={0.12} />
        </pattern>
        <radialGradient id="furnace" cx="0.5" cy="0.6" r="0.6">
          <stop offset="0" stopColor="#ff4a1a" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ff4a1a" stopOpacity="0" />
        </radialGradient>
        <filter id="nightmareWarp">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.012" numOctaves={2} seed={3}>
            <animate attributeName="baseFrequency" dur="14s" values="0.006 0.012;0.009 0.006;0.006 0.012" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" scale={28} />
        </filter>
      </defs>
      <rect width={W} height={H} fill="#1a0f14" />
      <polygon points={`0,560 ${W},480 ${W},${H} 0,${H}`} fill="url(#checker)" />
      {/* sala de calderas */}
      <g>
        <path d="M60 0 V 400 Q 60 440 100 440 H 300 M 140 0 V 360 Q 140 380 160 380 H 300" stroke="#3b2622" strokeWidth={30} fill="none" />
        <rect x={290} y={300} width={160} height={220} rx={14} fill="#2a1a18" stroke="#0a0506" strokeWidth={6} />
        <rect x={320} y={420} width={100} height={70} fill="#1a0c0a" />
        <circle cx={370} cy={460} r={150} fill="url(#furnace)" className="ember" />
      </g>
      {/* puertas flotantes */}
      {[
        [700, 160, -8],
        [960, 90, 10],
        [1210, 230, -16],
      ].map(([x, y, r], i) => (
        <g key={i} className="float-door" style={{ animationDelay: `${i * 1.3}s` }} transform={`rotate(${r} ${x! + 60} ${y! + 120})`}>
          <rect x={x} y={y} width={120} height={240} fill="#2d1f22" stroke="#0a0506" strokeWidth={6} />
          <circle cx={x! + 100} cy={y! + 130} r={6} fill="#8a7356" />
          {i === 1 && <rect x={x! + 4} y={y! + 4} width={10} height={232} fill="#ffefc0" opacity={0.35} className="flicker" />}
        </g>
      ))}
      {/* reloj derretido */}
      <g transform="translate(560 560)">
        <path d="M -70 -60 C -70 -110 70 -110 70 -60 C 70 -10 40 30 20 90 C 14 110 0 110 -4 90 C -14 40 -70 0 -70 -60 Z" fill="#d8cfb6" stroke="#0a0506" strokeWidth={6} />
        <path d="M 0 -60 L 0 -88 M 0 -60 L 24 -48" stroke="#0a0506" strokeWidth={5} strokeLinecap="round" />
      </g>
      {/* escalera a ninguna parte */}
      <g transform="translate(1320 520) rotate(-12)">
        {Array.from({ length: 7 }, (_, i) => (
          <rect key={i} x={i * 34} y={-i * 34} width={80} height={16} fill="#3a2a2e" />
        ))}
      </g>
      {/* globo rojo */}
      <g className="balloon">
        <path d="M1460 300 Q 1450 420 1470 520 Q 1480 600 1462 700" stroke="#d8d0c0" strokeWidth={2} fill="none" opacity={0.6} />
        <ellipse cx={1460} cy={250} rx={52} ry={62} fill="#b0161b" />
        <ellipse cx={1442} cy={228} rx={12} ry={18} fill="#fff" opacity={0.28} />
        <path d="M1452 310 L1468 310 L1460 300 Z" fill="#8a1015" />
      </g>
    </g>
  );
}

// 7 ── LA HABITACIÓN DEL PÁNICO ───────────────────────────────
function ScenePanic({ onSecret }: SceneProps) {
  return (
    <g>
      <defs>
        <radialGradient id="alarm" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ff1f1f" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ff1f1f" stopOpacity="0" />
        </radialGradient>
        <pattern id="plate" width="200" height="200" patternUnits="userSpaceOnUse">
          <rect width="200" height="200" fill="#232526" />
          <rect x="4" y="4" width="192" height="192" fill="none" stroke="#151617" strokeWidth={4} />
          {[12, 188].map((x) => [12, 188].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r={4} fill="#3a3c3d" />))}
        </pattern>
        <linearGradient id="sweep" x1="0" x2="1">
          <stop offset="0" stopColor="#ff2020" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ff2020" stopOpacity="0.22" />
          <stop offset="1" stopColor="#ff2020" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#plate)" />
      <rect x={0} y={700} width={W} height={200} fill="#111213" />
      {Array.from({ length: 20 }, (_, i) => (
        <line key={i} x1={i * 80} y1={700} x2={i * 80 - 60} y2={900} stroke="#1d1f20" strokeWidth={4} />
      ))}
      {/* muro de monitores */}
      <g>
        {Array.from({ length: 9 }, (_, i) => {
          const x = 120 + (i % 3) * 190;
          const y = 120 + Math.floor(i / 3) * 150;
          return (
            <g key={i}>
              <rect x={x} y={y} width={170} height={130} rx={8} fill="#0e1011" stroke="#050606" strokeWidth={6} />
              <rect x={x + 10} y={y + 10} width={150} height={110} fill={i === 4 ? '#3a0d0d' : '#1d2b26'} className={i % 4 === 1 ? 'monitor-static' : 'monitor'} />
              <text x={x + 16} y={y + 30} fill="#c8e0d0" fontFamily="VT323, monospace" fontSize={20} opacity={0.75}>
                {['CAM 01 · HAB', 'CAM 02 · HOTEL', 'CAM 03 · SÓTANO', 'CAM 04 · SALA', 'CAM 05 · ???', 'CAM 06 · CASA', 'CAM 07 · SUEÑO', 'CAM 08 · PASILLO', 'CAM 09 · TÚ'][i]}
              </text>
              {i === 8 && <circle cx={x + 85} cy={y + 75} r={18} fill="#c8e0d0" opacity={0.3} className="blink" />}
            </g>
          );
        })}
      </g>
      {/* puerta acorazada */}
      <g>
        <circle cx={1150} cy={410} r={250} fill="#2c2f31" stroke="#0b0c0d" strokeWidth={14} />
        <circle cx={1150} cy={410} r={200} fill="#35393b" stroke="#17191a" strokeWidth={8} />
        <g className="vault-wheel" style={{ transformOrigin: '1150px 410px' }}>
          <circle cx={1150} cy={410} r={70} fill="none" stroke="#8a8f91" strokeWidth={14} />
          {[0, 60, 120].map((a) => (
            <line key={a} x1={1150} y1={330} x2={1150} y2={490} stroke="#8a8f91" strokeWidth={12} transform={`rotate(${a} 1150 410)`} />
          ))}
          <circle cx={1150} cy={410} r={20} fill="#5a5f61" />
        </g>
        {Array.from({ length: 12 }, (_, i) => (
          <circle key={i} cx={1150 + Math.cos((i / 12) * Math.PI * 2) * 225} cy={410 + Math.sin((i / 12) * Math.PI * 2) * 225} r={9} fill="#1a1c1d" />
        ))}
      </g>
      {/* placa A113 */}
      <g className="secret-plaque" {...secretProps(() => onSecret?.('a113'), 'Placa')}>
        <rect x={1430} y={150} width={110} height={50} rx={4} fill="#b19a5a" stroke="#3a3020" strokeWidth={4} />
        <text x={1485} y={187} fontFamily="Anton, sans-serif" fontSize={30} fill="#2a2214" textAnchor="middle">A113</text>
      </g>
      {/* baliza */}
      <g>
        <rect x={760} y={40} width={60} height={30} fill="#1a1a1a" />
        <ellipse cx={790} cy={84} rx={34} ry={22} fill="#a10f0f" className="alarm-light" />
        <circle cx={790} cy={90} r={300} fill="url(#alarm)" className="alarm-glow" />
      </g>
      <rect x={-400} y={0} width={600} height={H} fill="url(#sweep)" className="alarm-sweep" />
    </g>
  );
}

const SCENES: Record<SceneSet, Array<(p: SceneProps) => ReactNode>> = {
  terror: [SceneRoom, SceneHotel, SceneBasement, SceneInterrogation, SceneHaunted, SceneNightmare, ScenePanic],
  clasica: CLASICA_SCENES,
  dibujos: DIBUJOS_SCENES,
};

export interface RoomProps {
  phase: number; // 1..7: estancia dentro del juego de escenarios
  /** Juego de escenarios. Sin él, el de la primera estancia de la versión elegida. */
  set?: SceneSet;
  danger?: boolean;
  flash?: 'good' | 'bad' | 'great' | null;
  intensity?: number; // 0..1 extra (noche sin fin)
  dim?: boolean;
  onSecret?: (id: string) => void;
}

export const Room = memo(function Room({ phase, set, danger, flash, intensity = 0, dim, onSecret }: RoomProps) {
  const edition = useProfile().settings.edition;
  const s = set ?? PHASES_BY_EDITION[edition][0]!.set;
  const p = Math.max(1, Math.min(7, phase));
  const Scene = SCENES[s][p - 1]!;
  return (
    <div
      className={`room set-${s} phase-${p} ${danger ? 'is-danger' : ''} ${dim ? 'is-dim' : ''} ${flash ? `flash-${flash}` : ''}`}
      style={{ ['--intensity' as string]: String(intensity) }}
      aria-hidden={onSecret ? undefined : true}
    >
      <svg className="room-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" role="group" aria-label="Escenario">
        <Scene onSecret={onSecret} />
      </svg>
      <div className="room-fog" />
      <div className="room-vignette" />
      <div className="room-danger" />
    </div>
  );
});
