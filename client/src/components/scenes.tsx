// ─────────────────────────────────────────────────────────────
// ESCENARIOS DE LAS VERSIONES CLÁSICA Y DIBUJOS ANIMADOS
// Ilustraciones SVG originales (sin personajes, fotogramas ni logotipos
// de ningún estudio o programa). Mismo lienzo que las de terror: 1600×900.
// Tonos oscuros de fondo para que el texto de la partida se lea encima.
// ─────────────────────────────────────────────────────────────

const W = 1600;
const H = 900;

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Pseudoaleatorio fijo (las escenas no cambian entre renderizados). */
const r = (i: number, k = 1) => {
  const x = Math.sin(i * 12.9898 * k + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

function Stars({ n, y = 0, h = H, color = '#fff' }: { n: number; y?: number; h?: number; color?: string }) {
  return (
    <g>
      {range(n).map((i) => (
        <circle key={i} cx={r(i) * W} cy={y + r(i, 2) * h} r={0.8 + r(i, 3) * 2.2} fill={color} className={i % 4 === 0 ? 'twinkle' : undefined} style={{ animationDelay: `${-r(i, 4) * 4}s` }} opacity={0.4 + r(i, 5) * 0.5} />
      ))}
    </g>
  );
}

function Spotlight({ x, color, delay = 0 }: { x: number; color: string; delay?: number }) {
  return <polygon points={`${x - 30},0 ${x + 30},0 ${x + 260},${H} ${x - 260},${H}`} fill={color} opacity={0.13} className="sweep" style={{ animationDelay: `${delay}s`, transformOrigin: `${x}px 0px` }} />;
}

// ════════════════════ CLÁSICA ════════════════════

// 1 · El plató: atril, pantalla de puntos y focos.
function ClPlato() {
  return (
    <g>
      <defs>
        <radialGradient id="clStage" cx="0.5" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#1f3463" />
          <stop offset="1" stopColor="#070c1a" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#clStage)" />
      {/* pantalla gigante de bombillas */}
      <rect x={480} y={90} width={640} height={300} rx={18} fill="#0b1224" stroke="#d9a92a" strokeWidth={6} />
      {range(12).map((i) => range(5).map((j) => <circle key={`${i}-${j}`} cx={530 + i * 49} cy={130 + j * 55} r={9} fill={(i + j) % 3 === 0 ? '#f0c34a' : '#24365f'} className={(i + j) % 3 === 0 ? 'twinkle' : undefined} style={{ animationDelay: `${-(i + j) * 0.25}s` }} />))}
      {/* marco de bombillas del escenario */}
      {range(26).map((i) => <circle key={i} cx={60 + i * 59} cy={40} r={8} fill="#f0c34a" opacity={0.85} className="twinkle" style={{ animationDelay: `${-i * 0.2}s` }} />)}
      {/* suelo brillante */}
      <rect x={0} y={640} width={W} height={260} fill="#0d1630" />
      {range(9).map((i) => <ellipse key={i} cx={800} cy={760} rx={120 + i * 90} ry={22 + i * 12} fill="none" stroke="#d9a92a" strokeOpacity={0.12} strokeWidth={3} />)}
      {/* atriles */}
      {[360, 800, 1240].map((x, i) => (
        <g key={x}>
          <path d={`M${x - 110} 560 L${x + 110} 560 L${x + 85} 760 L${x - 85} 760 Z`} fill="#16244a" stroke="#d9a92a" strokeWidth={5} />
          <rect x={x - 70} y={590} width={140} height={44} rx={6} fill="#060a16" />
          <text x={x} y={624} textAnchor="middle" fontFamily="VT323, monospace" fontSize={36} fill={i === 1 ? '#f0c34a' : '#7fb0d9'}>{['120', '???', '085'][i]}</text>
          <circle cx={x} cy={540} r={16} fill={i === 1 ? '#e0463f' : '#2f4a80'} stroke="#060a16" strokeWidth={4} />
        </g>
      ))}
      <Spotlight x={300} color="#f0c34a" />
      <Spotlight x={1300} color="#f0c34a" delay={-3} />
    </g>
  );
}

// 2 · La biblioteca: estanterías, reloj de péndulo y lámpara verde.
function ClBiblioteca() {
  const colors = ['#7a2e2e', '#2e4f7a', '#3d6b47', '#8a6a12', '#5b3d7a', '#6b4b2e'];
  return (
    <g>
      <rect width={W} height={H} fill="#140f0c" />
      {[0, 1, 2].map((s) => (
        <g key={s} transform={`translate(${s === 1 ? 1100 : s * 1240 - 40} 0)`}>
          <rect x={0} y={60} width={s === 1 ? 460 : 400} height={640} fill="#2a1c13" stroke="#170f0a" strokeWidth={10} />
          {range(5).map((row) => (
            <g key={row}>
              <rect x={10} y={180 + row * 120} width={s === 1 ? 440 : 380} height={12} fill="#170f0a" />
              {range(s === 1 ? 17 : 15).map((b) => {
                const h = 70 + r(b + row * 20 + s * 100) * 30;
                return <rect key={b} x={18 + b * 25} y={180 + row * 120 - h} width={21} height={h} fill={colors[(b + row + s) % colors.length]} opacity={0.85} />;
              })}
            </g>
          ))}
        </g>
      ))}
      {/* reloj de péndulo */}
      <g>
        <rect x={720} y={140} width={160} height={520} rx={12} fill="#3a2516" stroke="#170f0a" strokeWidth={8} />
        <circle cx={800} cy={240} r={60} fill="#e9dcc0" stroke="#8a6a12" strokeWidth={8} />
        <line x1={800} y1={240} x2={800} y2={200} stroke="#1b1715" strokeWidth={5} className="clock-hand" style={{ transformOrigin: '800px 240px' }} />
        <line x1={800} y1={240} x2={830} y2={250} stroke="#1b1715" strokeWidth={4} />
        <g className="pendulum" style={{ transformOrigin: '800px 320px' }}>
          <line x1={800} y1={320} x2={800} y2={560} stroke="#8a6a12" strokeWidth={5} />
          <circle cx={800} cy={570} r={26} fill="#d9a92a" />
        </g>
      </g>
      {/* mesa con lámpara y libro abierto */}
      <rect x={260} y={690} width={1080} height={30} fill="#3a2516" />
      <rect x={0} y={720} width={W} height={180} fill="#0c0806" />
      <g>
        <path d="M430 690 L470 600 L560 600 L600 690 Z" fill="#2f6b4a" />
        <rect x={505} y={600} width={10} height={90} fill="#8a6a12" />
        <ellipse cx={515} cy={700} rx={220} ry={60} fill="#f0d68a" opacity={0.12} />
      </g>
      <path d="M980 690 Q 1060 660 1140 690 Q 1220 660 1300 690 L1300 700 L980 700 Z" fill="#e9dcc0" />
    </g>
  );
}

// 3 · El laboratorio: matraces burbujeantes, tabla periódica y microscopio.
function ClLaboratorio() {
  return (
    <g>
      <rect width={W} height={H} fill="#0a1a1f" />
      {/* tabla periódica estilizada */}
      <g opacity={0.8}>
        {range(18).map((c) => range(7).map((f) => {
          if ((f === 0 && c > 0 && c < 17) || (f < 3 && c > 1 && c < 12)) return null;
          return <rect key={`${c}-${f}`} x={300 + c * 56} y={80 + f * 50} width={50} height={44} rx={4} fill={['#1f5a63', '#2a4f7a', '#6b4b2e', '#3d6b47'][(c + f) % 4]} opacity={0.75} />;
        }))}
      </g>
      {/* mesa */}
      <rect x={0} y={620} width={W} height={24} fill="#cfd8de" opacity={0.25} />
      <rect x={0} y={644} width={W} height={256} fill="#071114" />
      {/* matraces */}
      {[
        [380, '#35c4a1'],
        [560, '#ff5fae'],
        [1080, '#f0c34a'],
      ].map(([x, c], i) => (
        <g key={i}>
          <path d={`M${(x as number) - 22} 440 L${(x as number) - 22} 520 L${(x as number) - 80} 620 L${(x as number) + 80} 620 L${(x as number) + 22} 520 L${(x as number) + 22} 440 Z`} fill="#cfe9ee" opacity={0.18} stroke="#cfe9ee" strokeOpacity={0.5} strokeWidth={4} />
          <path d={`M${(x as number) - 60} 585 L${(x as number) + 60} 585 L${(x as number) + 80} 620 L${(x as number) - 80} 620 Z`} fill={c as string} opacity={0.8} />
          {range(4).map((b) => <circle key={b} cx={(x as number) - 15 + b * 10} cy={590} r={4 + (b % 2) * 2} fill={c as string} className="rise" style={{ animationDelay: `${-b * 0.7 - i}s` }} />)}
        </g>
      ))}
      {/* microscopio */}
      <g fill="#2f4a5a" stroke="#0a1a1f" strokeWidth={4}>
        <rect x={760} y={590} width={140} height={30} rx={6} />
        <path d="M790 590 L800 420 L840 420 L830 590 Z" />
        <rect x={800} y={340} width={36} height={110} rx={8} transform="rotate(-18 818 395)" />
        <rect x={830} y={510} width={70} height={14} />
      </g>
      {/* átomo girando */}
      <g transform="translate(1320 380)">
        <circle r={14} fill="#ff8cc6" />
        {[0, 60, 120].map((a) => <ellipse key={a} rx={90} ry={30} fill="none" stroke="#7fb0d9" strokeWidth={3} opacity={0.7} transform={`rotate(${a})`} />)}
        <g className="spin-slow"><circle cx={90} cy={0} r={7} fill="#f0c34a" /></g>
      </g>
    </g>
  );
}

// 4 · El estadio: gradas de noche, focos y marcador.
function ClEstadio() {
  return (
    <g>
      <rect width={W} height={H} fill="#060b18" />
      <Stars n={40} h={200} />
      {/* gradas con público (puntos) */}
      {range(6).map((row) => (
        <g key={row}>
          <rect x={0} y={250 + row * 50} width={W} height={50} fill={row % 2 ? '#101c3a' : '#0c1630'} />
          {range(70).map((i) => <circle key={i} cx={12 + i * 23 + (row % 2) * 11} cy={268 + row * 50} r={8} fill={['#d9a92a', '#7fb0d9', '#e9dcc0', '#c8312f', '#3d6b47'][(i * 7 + row * 3) % 5]} opacity={0.55} className={(i + row) % 9 === 0 ? 'crowd' : undefined} style={{ animationDelay: `${-((i + row) % 5) * 0.3}s` }} />)}
        </g>
      ))}
      {/* campo */}
      <path d={`M0 560 L${W} 560 L${W} ${H} L0 ${H} Z`} fill="#1c4a2c" />
      {range(8).map((i) => <rect key={i} x={i * 200} y={560} width={100} height={340} fill="#225634" />)}
      <ellipse cx={800} cy={730} rx={260} ry={80} fill="none" stroke="#e9dcc0" strokeOpacity={0.6} strokeWidth={5} />
      <line x1={800} y1={560} x2={800} y2={H} stroke="#e9dcc0" strokeOpacity={0.6} strokeWidth={5} />
      {/* torres de focos */}
      {[120, 1480].map((x) => (
        <g key={x}>
          <rect x={x - 6} y={60} width={12} height={200} fill="#2a3658" />
          <rect x={x - 60} y={40} width={120} height={50} rx={6} fill="#e9dcc0" className="flicker-soft" />
          <polygon points={`${x - 60},90 ${x + 60},90 ${x + 400},${H} ${x - 400},${H}`} fill="#e9dcc0" opacity={0.05} />
        </g>
      ))}
      {/* marcador */}
      <rect x={620} y={70} width={360} height={140} rx={10} fill="#04070f" stroke="#d9a92a" strokeWidth={5} />
      <text x={800} y={165} textAnchor="middle" fontFamily="VT323, monospace" fontSize={84} fill="#f0c34a">
        2 <tspan className="blink">:</tspan> 2
      </text>
    </g>
  );
}

// 5 · El museo: columnas, vitrinas y un esqueleto de dinosaurio.
function ClMuseo() {
  return (
    <g>
      <rect width={W} height={H} fill="#16120e" />
      <rect x={0} y={0} width={W} height={90} fill="#221b14" />
      {/* columnas */}
      {[120, 420, 1180, 1480].map((x) => (
        <g key={x} fill="#3a2f24">
          <rect x={x - 45} y={90} width={90} height={540} />
          {range(5).map((i) => <rect key={i} x={x - 35 + i * 16} y={100} width={6} height={520} fill="#2a2119" />)}
          <rect x={x - 60} y={90} width={120} height={26} />
          <rect x={x - 60} y={610} width={120} height={26} />
        </g>
      ))}
      {/* esqueleto de dinosaurio (original, de líneas) */}
      <g stroke="#d9cdb4" strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.8}>
        <path d="M560 420 Q 700 300 860 360 Q 980 400 1060 330 Q 1100 300 1130 320" />
        {range(10).map((i) => <path key={i} d={`M${620 + i * 32} ${400 - (i < 6 ? i * 6 : (10 - i) * 8)} q 4 50 -8 80`} />)}
        <path d="M700 380 L680 560 M760 370 L790 560 M940 390 L930 560 M990 380 L1020 560" />
        <path d="M1130 320 q 40 -10 50 15 q -20 20 -55 10" fill="#d9cdb4" fillOpacity={0.2} />
        <path d="M560 420 Q 470 470 420 540" />
      </g>
      <rect x={620} y={560} width={460} height={40} fill="#2a2119" />
      {/* vitrina con jarrón */}
      <g>
        <rect x={250} y={500} width={140} height={130} fill="#9fb6c9" opacity={0.12} stroke="#9fb6c9" strokeOpacity={0.4} strokeWidth={3} />
        <path d="M300 620 Q 280 580 300 550 Q 290 530 305 520 L335 520 Q 350 530 340 550 Q 360 580 340 620 Z" fill="#a1522e" />
        <path d="M292 575 L348 575" stroke="#1b1715" strokeWidth={4} />
      </g>
      {/* suelo de damero */}
      {range(16).map((i) => range(3).map((j) => <rect key={`${i}-${j}`} x={i * 100} y={636 + j * 88} width={100} height={88} fill={(i + j) % 2 ? '#2a2119' : '#1a140f'} />))}
      {/* foco sobre el esqueleto */}
      <g className="flicker-soft">
        <polygon points="800,90 860,90 1100,600 560,600" fill="#f0d68a" opacity={0.08} />
      </g>
    </g>
  );
}

// 6 · El observatorio: cúpula abierta, telescopio, globo terráqueo y constelaciones.
function ClObservatorio() {
  return (
    <g>
      <rect width={W} height={H} fill="#050915" />
      <Stars n={110} h={520} />
      {/* constelación */}
      <g stroke="#7fb0d9" strokeOpacity={0.5} strokeWidth={2} fill="#e9dcc0">
        <path d="M980 120 L1060 170 L1150 150 L1210 220 L1300 200" fill="none" />
        {[[980, 120], [1060, 170], [1150, 150], [1210, 220], [1300, 200]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={5} />)}
      </g>
      <circle cx={300} cy={150} r={60} fill="#e9dcc0" opacity={0.9} />
      <circle cx={280} cy={140} r={10} fill="#cfc4ab" />
      {/* cúpula */}
      <path d={`M0 560 Q 800 300 ${W} 560 L${W} ${H} L0 ${H} Z`} fill="#141b30" />
      <path d={`M0 560 Q 800 300 ${W} 560`} fill="none" stroke="#2a3658" strokeWidth={14} />
      {/* telescopio */}
      <g>
        <rect x={700} y={340} width={360} height={70} rx={30} fill="#8a6a12" transform="rotate(-24 880 375)" />
        <rect x={1020} y={250} width={50} height={96} rx={10} fill="#d9a92a" transform="rotate(-24 1045 298)" />
        <path d="M840 420 L780 640 M880 420 L880 640 M920 420 L980 640" stroke="#2a3658" strokeWidth={14} />
      </g>
      {/* globo terráqueo */}
      <g transform="translate(330 610)">
        <path d="M0 90 L0 130 M-50 130 L50 130" stroke="#8a6a12" strokeWidth={10} />
        <circle r={86} fill="#1f5a63" />
        <g className="globe-turn">
          <path d="M-60 -30 q 30 -30 60 -10 q 10 30 -20 40 q -30 10 -40 -30 Z M10 20 q 40 0 50 30 q -30 20 -50 0 Z" fill="#3d6b47" />
        </g>
        <circle r={86} fill="none" stroke="#d9a92a" strokeWidth={6} />
      </g>
      {/* mapa antiguo */}
      <g transform="rotate(4 1300 660)">
        <rect x={1160} y={580} width={280} height={180} fill="#d9c9a0" />
        <path d="M1190 640 q 40 -30 80 0 t 80 10 M1200 700 q 50 20 100 -10 t 90 0" stroke="#6b4b2e" strokeWidth={4} fill="none" />
        <path d="M1380 600 l 0 40 M1360 620 l 40 0" stroke="#7a2e2e" strokeWidth={4} />
      </g>
    </g>
  );
}

// 7 · La gran final: telón, confeti dorado, cheque gigante y focos cruzados.
function ClFinal() {
  return (
    <g>
      <rect width={W} height={H} fill="#0a0612" />
      {/* telón */}
      {range(14).map((i) => <path key={i} d={`M${i * 60} 0 Q ${i * 60 + 30} 300 ${i * 60 + 10} ${H}`} stroke={i % 2 ? '#5a1020' : '#7a1a2c'} strokeWidth={60} fill="none" className="sway" style={{ animationDelay: `${-i * 0.4}s` }} />)}
      {range(14).map((i) => <path key={i} d={`M${W - i * 60} 0 Q ${W - i * 60 - 30} 300 ${W - i * 60 - 10} ${H}`} stroke={i % 2 ? '#5a1020' : '#7a1a2c'} strokeWidth={60} fill="none" className="sway delay" />)}
      <rect x={0} y={0} width={W} height={70} fill="#8a6a12" />
      {range(40).map((i) => <path key={i} d={`M${i * 40} 70 l 20 26 l 20 -26`} fill="#d9a92a" />)}
      {/* escenario con escalones */}
      <rect x={300} y={640} width={1000} height={40} fill="#d9a92a" />
      <rect x={340} y={680} width={920} height={40} fill="#b28a1e" />
      <rect x={380} y={720} width={840} height={180} fill="#5a4210" />
      {/* trofeo */}
      <g transform="translate(800 470)">
        <path d="M-90 -120 L90 -120 Q 90 20 0 40 Q -90 20 -90 -120 Z" fill="#f0c34a" />
        <path d="M-90 -100 q -60 0 -50 50 q 10 40 60 40 M90 -100 q 60 0 50 50 q -10 40 -60 40" stroke="#f0c34a" strokeWidth={14} fill="none" />
        <rect x={-18} y={40} width={36} height={70} fill="#d9a92a" />
        <rect x={-70} y={110} width={140} height={50} fill="#8a6a12" />
        <path d="M-40 -100 L-30 -10" stroke="#fff6d8" strokeWidth={10} opacity={0.5} />
      </g>
      {/* confeti */}
      {range(60).map((i) => <rect key={i} x={r(i) * W} y={r(i, 2) * 600} width={10} height={18} fill={['#f0c34a', '#e9dcc0', '#7fb0d9', '#e0463f'][i % 4]} className="fall" style={{ animationDelay: `${-r(i, 3) * 6}s`, animationDuration: `${5 + r(i, 4) * 4}s` }} transform={`rotate(${r(i, 5) * 90} ${r(i) * W} ${r(i, 2) * 600})`} opacity={0.8} />)}
      <Spotlight x={500} color="#f0c34a" />
      <Spotlight x={1100} color="#f0c34a" delay={-2.5} />
    </g>
  );
}

// ════════════════════ DIBUJOS ANIMADOS ════════════════════

// 1 · El cuarto de juegos: cubos, peonza, cohete de juguete y estantería de peluches.
function DbCuarto() {
  return (
    <g>
      <rect width={W} height={H} fill="#1f1640" />
      {/* papel pintado de nubes */}
      {range(10).map((i) => <path key={i} d={`M${(i % 5) * 340 + 60 + (i > 4 ? 170 : 0)} ${120 + (i > 4 ? 200 : 0)} a 30 30 0 0 1 50 -20 a 36 36 0 0 1 66 10 a 26 26 0 0 1 10 46 h -116 a 24 24 0 0 1 -10 -36 Z`} fill="#2c2160" />)}
      {/* ventana con luna sonriente */}
      <rect x={1120} y={110} width={300} height={240} rx={20} fill="#120c2a" stroke="#ff8cc6" strokeWidth={10} />
      <circle cx={1270} cy={230} r={60} fill="#ffe08a" />
      <path d="M1245 225 q 6 -8 12 0 M1283 225 q 6 -8 12 0 M1250 252 q 20 18 40 0" stroke="#5a3a10" strokeWidth={5} fill="none" strokeLinecap="round" />
      {/* suelo y alfombra */}
      <rect x={0} y={620} width={W} height={280} fill="#2b1d4f" />
      <ellipse cx={800} cy={760} rx={560} ry={110} fill="#a1286f" opacity={0.55} />
      <ellipse cx={800} cy={760} rx={460} ry={80} fill="none" stroke="#ffd84d" strokeWidth={8} strokeDasharray="30 20" opacity={0.6} />
      {/* cubos con letras */}
      {[['A', '#ff5fae', 260], ['B', '#6fe0c4', 380], ['C', '#ffd84d', 320]].map(([l, c, x], i) => (
        <g key={l as string} transform={`translate(${x} ${i === 2 ? 500 : 600})`}>
          <rect width={110} height={110} rx={10} fill={c as string} stroke="#1f1640" strokeWidth={6} />
          <text x={55} y={82} textAnchor="middle" fontFamily="Anton, sans-serif" fontSize={74} fill="#1f1640">{l}</text>
        </g>
      ))}
      {/* peonza girando */}
      <g transform="translate(1100 640)">
        <g className="wobble">
          <path d="M-70 -60 Q 0 -110 70 -60 L 0 60 Z" fill="#6fe0c4" stroke="#1f1640" strokeWidth={6} />
          <path d="M-70 -60 Q 0 -30 70 -60" fill="none" stroke="#ff5fae" strokeWidth={10} />
          <rect x={-6} y={-120} width={12} height={40} fill="#ffd84d" />
        </g>
      </g>
      {/* cohete de juguete */}
      <g transform="translate(760 420)" className="bob">
        <path d="M0 -110 Q 50 -60 40 60 L -40 60 Q -50 -60 0 -110 Z" fill="#e9e3ff" stroke="#1f1640" strokeWidth={6} />
        <circle cy={-20} r={20} fill="#6fe0c4" stroke="#1f1640" strokeWidth={6} />
        <path d="M-40 30 L-80 90 L-40 60 Z M40 30 L80 90 L40 60 Z" fill="#ff5fae" />
      </g>
      {/* estantería con peluches (formas genéricas) */}
      <rect x={60} y={300} width={360} height={14} fill="#120c2a" />
      <g transform="translate(140 240)">
        <circle r={44} fill="#c58a5a" /><circle cx={-34} cy={-34} r={16} fill="#c58a5a" /><circle cx={34} cy={-34} r={16} fill="#c58a5a" />
        <circle cx={-14} cy={-4} r={5} fill="#1f1640" /><circle cx={14} cy={-4} r={5} fill="#1f1640" /><ellipse cy={14} rx={12} ry={9} fill="#e8c4a0" />
      </g>
      <g transform="translate(320 250)">
        <ellipse rx={40} ry={46} fill="#8fd0ff" /><path d="M-26 -40 L-36 -90 L-10 -46 M26 -40 L36 -90 L10 -46" fill="#8fd0ff" />
        <circle cx={-12} cy={-8} r={5} fill="#1f1640" /><circle cx={12} cy={-8} r={5} fill="#1f1640" />
      </g>
    </g>
  );
}

// 2 · El bosque encantado: árboles redondos, setas luminosas y luciérnagas.
function DbBosque() {
  return (
    <g>
      <rect width={W} height={H} fill="#0d1f2a" />
      <Stars n={30} h={250} color="#e9fff7" />
      {/* colinas */}
      <path d={`M0 520 Q 300 420 620 500 T 1200 480 T ${W} 500 L${W} ${H} L0 ${H} Z`} fill="#123629" />
      <path d={`M0 640 Q 400 560 800 640 T ${W} 620 L${W} ${H} L0 ${H} Z`} fill="#174532" />
      {/* árboles con ojos amables */}
      {[[180, 1], [520, 0.8], [1180, 0.9], [1450, 1.1]].map(([x, s], i) => (
        <g key={i} transform={`translate(${x} 560) scale(${s})`}>
          <rect x={-22} y={-40} width={44} height={140} fill="#4a3020" />
          <circle cy={-130} r={120} fill={['#2f7a4f', '#3d8a5a', '#2f7a4f', '#25694a'][i]} className="sway" style={{ animationDelay: `${-i}s` }} />
          <g className="eyes-blink-soft" style={{ animationDelay: `${-i * 2}s` }}>
            <ellipse cx={-30} cy={-130} rx={12} ry={16} fill="#fff8e0" /><ellipse cx={30} cy={-130} rx={12} ry={16} fill="#fff8e0" />
            <circle cx={-28} cy={-126} r={6} fill="#0d1f2a" /><circle cx={32} cy={-126} r={6} fill="#0d1f2a" />
          </g>
        </g>
      ))}
      {/* setas luminosas */}
      {[[700, '#ff5fae'], [780, '#6fe0c4'], [960, '#ffd84d'], [1030, '#ff5fae']].map(([x, c], i) => (
        <g key={i} transform={`translate(${x} ${700 + (i % 2) * 30})`}>
          <ellipse cy={-10} rx={70} ry={30} fill={c as string} opacity={0.15} />
          <rect x={-10} y={-50} width={20} height={50} rx={8} fill="#f5ecd8" />
          <path d="M-48 -46 Q 0 -110 48 -46 Z" fill={c as string} />
          <circle cx={-16} cy={-66} r={7} fill="#fff" opacity={0.8} /><circle cx={14} cy={-74} r={5} fill="#fff" opacity={0.8} />
        </g>
      ))}
      {/* luciérnagas */}
      {range(24).map((i) => <circle key={i} cx={r(i) * W} cy={380 + r(i, 2) * 380} r={4} fill="#fff59a" className="firefly" style={{ animationDelay: `${-r(i, 3) * 6}s` }} />)}
    </g>
  );
}

// 3 · El fondo del mar: algas, cofre, peces y burbujas.
function DbMar() {
  return (
    <g>
      <defs>
        <linearGradient id="dbSea" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#0f4a6b" />
          <stop offset="1" stopColor="#071a30" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#dbSea)" />
      {range(6).map((i) => <polygon key={i} points={`${150 + i * 260},0 ${230 + i * 260},0 ${330 + i * 260},${H} ${110 + i * 260},${H}`} fill="#8fe3ff" opacity={0.05} className="sway" style={{ animationDelay: `${-i}s` }} />)}
      {/* arena */}
      <path d={`M0 720 Q 400 680 800 720 T ${W} 710 L${W} ${H} L0 ${H} Z`} fill="#c9a66b" opacity={0.75} />
      {/* algas */}
      {[100, 160, 420, 1250, 1320, 1500].map((x, i) => <path key={x} d={`M${x} ${H} q -30 -80 0 -160 t 0 -160 t 0 -120`} stroke={i % 2 ? '#2f9a5f' : '#3fbf7a'} strokeWidth={22} fill="none" strokeLinecap="round" className="kelp" style={{ animationDelay: `${-i * 0.7}s` }} />)}
      {/* cofre */}
      <g transform="translate(980 650)">
        <rect x={-90} y={0} width={180} height={90} rx={8} fill="#7a4a20" stroke="#3a2010" strokeWidth={6} />
        <path d="M-90 0 Q 0 -70 90 0 Z" fill="#8a5a28" stroke="#3a2010" strokeWidth={6} transform="rotate(-14 -90 0)" />
        <circle cx={0} cy={-6} r={40} fill="#ffd84d" opacity={0.3} className="twinkle" />
        <rect x={-12} y={20} width={24} height={30} fill="#ffd84d" />
      </g>
      {/* estrella de mar y concha */}
      <path d="M600 760 l 14 30 l 32 4 l -24 22 l 8 32 l -30 -16 l -30 16 l 8 -32 l -24 -22 l 32 -4 Z" fill="#ff8c6b" />
      <path d="M760 790 q 30 -60 60 0 Z" fill="#ffc8dd" />
      {/* peces */}
      {[[300, 260, '#ffd84d', 0], [1100, 330, '#ff5fae', -4], [600, 480, '#6fe0c4', -8]].map(([x, y, c, d], i) => (
        <g key={i} className="swim" style={{ animationDelay: `${d}s` }}>
          <g transform={`translate(${x} ${y})`}>
            <ellipse rx={60} ry={34} fill={c as string} />
            <path d="M50 0 L100 -34 L100 34 Z" fill={c as string} />
            <circle cx={-30} cy={-8} r={9} fill="#fff" /><circle cx={-32} cy={-8} r={5} fill="#071a30" />
            <path d="M-56 10 q 8 6 14 0" stroke="#071a30" strokeWidth={3} fill="none" />
          </g>
        </g>
      ))}
      {/* burbujas */}
      {range(18).map((i) => <circle key={i} cx={r(i) * W} cy={H - r(i, 2) * 200} r={6 + r(i, 3) * 12} fill="none" stroke="#bff3ff" strokeWidth={3} opacity={0.6} className="rise-long" style={{ animationDelay: `${-r(i, 4) * 10}s` }} />)}
    </g>
  );
}

// 4 · El castillo: torres con banderas, puente levadizo y un dragón dormido.
function DbCastillo() {
  return (
    <g>
      <rect width={W} height={H} fill="#1a1238" />
      <Stars n={60} h={420} color="#ffe9fb" />
      <circle cx={1350} cy={160} r={70} fill="#ffe9fb" opacity={0.9} />
      {/* montañas */}
      <path d={`M0 560 L240 340 L460 560 L700 300 L980 560 L1260 380 L${W} 560 L${W} ${H} L0 ${H} Z`} fill="#2a1d55" />
      {/* castillo */}
      <g fill="#c9b8ef" stroke="#1a1238" strokeWidth={6}>
        <rect x={560} y={360} width={480} height={300} />
        {range(8).map((i) => <rect key={i} x={560 + i * 62} y={336} width={40} height={30} />)}
        {[520, 1000].map((x) => (
          <g key={x}>
            <rect x={x} y={250} width={120} height={410} />
            <path d={`M${x - 14} 250 L${x + 60} 140 L${x + 134} 250 Z`} fill="#ff5fae" />
            <line x1={x + 60} y1={140} x2={x + 60} y2={90} stroke="#1a1238" strokeWidth={5} />
            <path d={`M${x + 60} 92 l 46 14 l -46 14 Z`} fill="#ffd84d" className="flag" />
            <rect x={x + 42} y={320} width={36} height={56} rx={18} fill="#ffd84d" stroke="none" className="flicker-soft" />
          </g>
        ))}
        <path d="M740 660 L740 520 Q 800 460 860 520 L860 660 Z" fill="#3a2a10" />
      </g>
      {/* foso y puente */}
      <rect x={0} y={660} width={W} height={60} fill="#2f6fa0" opacity={0.7} />
      <rect x={740} y={660} width={120} height={60} fill="#7a4a20" />
      <rect x={0} y={720} width={W} height={180} fill="#1f4a32" />
      {/* dragón dormido (original, redondito) */}
      <g transform="translate(1260 720)">
        <ellipse rx={150} ry={70} fill="#6fe0c4" stroke="#1a1238" strokeWidth={6} className="breathe-slow" />
        <path d="M-100 -50 L-80 -100 L-60 -55 L-40 -105 L-20 -60 L0 -108 L20 -60" fill="#ff8cc6" stroke="#1a1238" strokeWidth={5} />
        <ellipse cx={-170} cy={20} rx={70} ry={50} fill="#6fe0c4" stroke="#1a1238" strokeWidth={6} />
        <path d="M-200 14 q 12 8 24 0" stroke="#1a1238" strokeWidth={5} fill="none" strokeLinecap="round" />
        <path d="M140 20 q 80 20 90 -30 l 20 10 l -6 -30 l -20 10" fill="#6fe0c4" stroke="#1a1238" strokeWidth={5} />
        <text x={-170} y={-60} fontFamily="Anton, sans-serif" fontSize={40} fill="#e9e3ff" className="zzz">z</text>
        <text x={-140} y={-100} fontFamily="Anton, sans-serif" fontSize={30} fill="#e9e3ff" className="zzz" style={{ animationDelay: '-1s' }}>z</text>
      </g>
    </g>
  );
}

// 5 · Rumbo a las estrellas: planetas con anillos, cohete y estrella fugaz.
function DbEspacio() {
  return (
    <g>
      <rect width={W} height={H} fill="#0b0720" />
      <Stars n={160} color="#fffbe0" />
      <path d="M1300 80 L1500 140" stroke="#fffbe0" strokeWidth={4} opacity={0.8} className="shooting" />
      {/* planetas */}
      <g transform="translate(300 260)">
        <circle r={110} fill="#ff8cc6" />
        <path d="M-110 -10 q 110 30 220 0 M-100 40 q 100 30 200 0" stroke="#d65a9a" strokeWidth={12} fill="none" />
        <ellipse rx={190} ry={36} fill="none" stroke="#ffd84d" strokeWidth={10} transform="rotate(-16)" />
      </g>
      <circle cx={1350} cy={620} r={170} fill="#6fe0c4" />
      <circle cx={1290} cy={570} r={30} fill="#4fc0a4" /><circle cx={1410} cy={680} r={44} fill="#4fc0a4" /><circle cx={1390} cy={540} r={16} fill="#4fc0a4" />
      <circle cx={980} cy={180} r={40} fill="#ffd84d" />
      {/* cohete */}
      <g transform="translate(760 480) rotate(30)" className="bob">
        <path d="M0 -170 Q 80 -90 66 90 L -66 90 Q -80 -90 0 -170 Z" fill="#e9e3ff" stroke="#0b0720" strokeWidth={8} />
        <circle cy={-50} r={34} fill="#6fbfff" stroke="#0b0720" strokeWidth={8} />
        <path d="M-66 40 L-130 140 L-66 100 Z M66 40 L130 140 L66 100 Z" fill="#ff5fae" stroke="#0b0720" strokeWidth={6} />
        <path d="M-40 90 Q 0 260 40 90 Z" fill="#ffd84d" className="flame" />
      </g>
      {/* asteroides */}
      {range(5).map((i) => <circle key={i} cx={460 + i * 170} cy={760 - (i % 2) * 90} r={16 + (i % 3) * 8} fill="#4a3f6b" />)}
    </g>
  );
}

// 6 · La guarida del villano: palancas, pantalla con plano, botón rojo y sillón.
function DbGuarida() {
  return (
    <g>
      <rect width={W} height={H} fill="#140c22" />
      {/* tubos y engranajes */}
      <path d="M0 120 H 420 V 40 M1600 160 H 1200 V 60" stroke="#3a2a5a" strokeWidth={30} fill="none" />
      <g transform="translate(1420 300)">
        <g className="spin-slow">
          <circle r={80} fill="#3a2a5a" />{range(8).map((i) => <rect key={i} x={-14} y={-104} width={28} height={30} fill="#3a2a5a" transform={`rotate(${i * 45})`} />)}<circle r={24} fill="#140c22" />
        </g>
      </g>
      {/* pantalla con plano malvado */}
      <rect x={480} y={110} width={640} height={340} rx={14} fill="#06140e" stroke="#6fe0c4" strokeWidth={6} />
      <g stroke="#6fe0c4" strokeWidth={3} fill="none" opacity={0.8}>
        <circle cx={800} cy={280} r={110} strokeDasharray="10 8" />
        <path d="M690 280 H 910 M800 170 V 390" />
        <path d="M560 400 L640 330 L700 360 L760 300" />
      </g>
      <text x={800} y={430} textAnchor="middle" fontFamily="VT323, monospace" fontSize={34} fill="#6fe0c4" className="blink">PLAN MAESTRO: 97 %</text>
      {/* consola con palancas y botón rojo */}
      <path d="M360 640 L1240 640 L1320 760 L280 760 Z" fill="#2a1d45" stroke="#0b0716" strokeWidth={6} />
      {range(6).map((i) => (
        <g key={i} transform={`translate(${440 + i * 70} 640)`}>
          <rect x={-6} y={-60} width={12} height={60} fill="#8a84a6" transform={`rotate(${i % 2 ? 18 : -18} 0 0)`} />
          <circle cx={i % 2 ? 18 : -18} cy={-58} r={12} fill={['#ffd84d', '#6fe0c4', '#ff5fae'][i % 3]} />
        </g>
      ))}
      <g transform="translate(1060 640)">
        <ellipse cy={-6} rx={70} ry={22} fill="#5a0e1e" />
        <ellipse cy={-22} rx={56} ry={20} fill="#ff3b5c" className="flicker-soft" />
      </g>
      {/* luces de alarma */}
      {[160, 1440].map((x, i) => <circle key={x} cx={x} cy={560} r={36} fill="#ff3b5c" className="blink" style={{ animationDelay: `${i * -0.5}s` }} opacity={0.8} />)}
      {/* sillón giratorio de espaldas */}
      <g transform="translate(800 720)">
        <rect x={-20} y={40} width={40} height={90} fill="#2a1d45" />
        <g className="turn">
          <path d="M-130 -200 Q 0 -260 130 -200 L 110 40 L -110 40 Z" fill="#4a1f5a" stroke="#0b0716" strokeWidth={8} />
        </g>
      </g>
      <rect x={0} y={840} width={W} height={60} fill="#0b0716" />
    </g>
  );
}

// 7 · El estudio de animación: mesa de luz, tira de fotogramas, lápices y claqueta.
function DbEstudio() {
  return (
    <g>
      <rect width={W} height={H} fill="#1b1330" />
      {/* bocetos colgados con pinzas */}
      <line x1={0} y1={90} x2={W} y2={110} stroke="#8a84a6" strokeWidth={3} />
      {range(7).map((i) => (
        <g key={i} transform={`rotate(${(i % 3) - 1} ${120 + i * 220} 100)`} className={i % 2 ? 'sway' : undefined}>
          <rect x={60 + i * 220} y={100} width={150} height={190} fill="#f5ecd8" />
          <rect x={125 + i * 220} y={88} width={20} height={30} fill="#ff5fae" />
          <circle cx={135 + i * 220} cy={180} r={34 + (i % 2) * 8} fill="none" stroke="#5a4a80" strokeWidth={4} />
          <path d={`M${110 + i * 220} 250 q 25 ${i % 2 ? -20 : 20} 50 0`} stroke="#5a4a80" strokeWidth={4} fill="none" />
        </g>
      ))}
      {/* tira de fotogramas que avanza */}
      <g className="filmstrip">
        <rect x={-400} y={360} width={2400} height={150} fill="#0b0716" />
        {range(24).map((i) => (
          <g key={i}>
            <rect x={-380 + i * 110} y={372} width={16} height={12} fill="#e9e3ff" />
            <rect x={-380 + i * 110} y={486} width={16} height={12} fill="#e9e3ff" />
            <rect x={-350 + i * 110} y={392} width={80} height={86} fill={['#ff5fae', '#6fe0c4', '#ffd84d', '#8fbfff'][i % 4]} opacity={0.75} />
            <circle cx={-310 + i * 110} cy={420 + (i % 4) * 8} r={14} fill="#1b1330" opacity={0.6} />
          </g>
        ))}
      </g>
      {/* mesa de luz */}
      <path d="M380 640 L1220 640 L1320 860 L280 860 Z" fill="#3a2a5a" />
      <path d="M470 660 L1130 660 L1200 820 L400 820 Z" fill="#fff6d8" opacity={0.85} className="flicker-soft" />
      <circle cx={800} cy={740} r={46} fill="none" stroke="#5a4a80" strokeWidth={5} />
      <path d="M770 740 q 30 30 60 0" stroke="#5a4a80" strokeWidth={5} fill="none" />
      {/* lápices y claqueta */}
      {[['#ffd84d', 1260], ['#ff5fae', 1300], ['#6fe0c4', 1340]].map(([c, x], i) => <rect key={i} x={x as number} y={560} width={22} height={140} rx={4} fill={c as string} transform={`rotate(${-12 + i * 10} ${x} 700)`} />)}
      <rect x={1260} y={690} width={120} height={60} fill="#2a1d45" />
      <g transform="translate(160 640)">
        <rect width={200} height={130} fill="#0b0716" stroke="#e9e3ff" strokeWidth={4} />
        <g className="clap" style={{ transformOrigin: '0px 0px' }}>
          <rect y={-40} width={200} height={36} fill="#e9e3ff" />
          {range(5).map((i) => <path key={i} d={`M${i * 44} -40 l 24 0 l -16 36 l -24 0 Z`} fill="#0b0716" />)}
        </g>
        <text x={100} y={80} textAnchor="middle" fontFamily="VT323, monospace" fontSize={34} fill="#e9e3ff">TOMA 7</text>
      </g>
    </g>
  );
}

export const CLASICA_SCENES = [ClPlato, ClBiblioteca, ClLaboratorio, ClEstadio, ClMuseo, ClObservatorio, ClFinal];
export const DIBUJOS_SCENES = [DbCuarto, DbBosque, DbMar, DbCastillo, DbEspacio, DbGuarida, DbEstudio];
