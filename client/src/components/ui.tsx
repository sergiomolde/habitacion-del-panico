import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react';
import { EDITIONS, EDITION_BY_ID, type CharacterId, type Phase, type Rank } from '@hdp/shared';
import { updateProfile, useProfile } from '../lib/profile';
import { Character } from './Character';
import { CHARACTERS, type Line } from '../lib/dialogue';
import { onAchievement, type Achievement } from '../lib/achievements';
import { sfx } from '../lib/audio';

// ── Logotipo ─────────────────────────────────────────────────
export function Logo({ size = 'lg' }: { size?: 'lg' | 'sm' }) {
  const edition = useProfile().settings.edition;
  return (
    <h1 className={`logo logo-${size}`} aria-label="Habitación del pánico">
      <span className="logo-top">HABITACIÓN</span>
      <span className="logo-mid">
        <span className="logo-del">DEL</span>
      </span>
      <span className="logo-bottom">
        P<span className="logo-a">Á</span>NICO
      </span>
      <span className="logo-drip" aria-hidden="true" />
      {edition !== 'terror' && <span className="logo-edition">{EDITION_BY_ID[edition].name}</span>}
    </h1>
  );
}

/** Selector de versión del juego: se guarda en el perfil y cambia desafío, clasificaciones, packs y tema. */
export function EditionPicker() {
  const edition = useProfile().settings.edition;
  return (
    <div className="edition-picker" role="group" aria-label="Versión del juego">
      {EDITIONS.map((e) => (
        <button
          key={e.id}
          type="button"
          className={`edition-opt ${e.id === edition ? 'on' : ''}`}
          aria-pressed={e.id === edition}
          title={e.tagline}
          onClick={() => {
            sfx('click');
            updateProfile((d) => {
              d.settings.edition = e.id;
            });
          }}
        >
          <span aria-hidden="true">{e.icon}</span> {e.name}
        </button>
      ))}
    </div>
  );
}

// ── Botones ──────────────────────────────────────────────────
export function Btn({
  children,
  onClick,
  variant = 'primary',
  disabled,
  type = 'button',
  className = '',
  ariaLabel,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'ghost' | 'danger' | 'paper';
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <button
      type={type}
      className={`btn btn-${variant} ${className}`}
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={() => {
        sfx('click');
        onClick?.();
      }}
    >
      {children}
    </button>
  );
}

export function TopBar({ title, onBack, right }: { title: string; onBack: () => void; right?: ReactNode }) {
  return (
    <header className="topbar">
      <button className="back" onClick={onBack} aria-label="Volver">
        ◀ <span>Volver</span>
      </button>
      <h1 className="topbar-title" tabIndex={-1}>{title}</h1>
      <div className="topbar-right">{right}</div>
    </header>
  );
}

// ── Burbuja de diálogo ───────────────────────────────────────
export function Speech({ line, chorus, compact }: { line: Line | null; chorus?: Line | null; compact?: boolean }) {
  const [shown, setShown] = useState('');
  useEffect(() => {
    if (!line) return;
    setShown('');
    let i = 0;
    const id = window.setInterval(() => {
      i += 2;
      setShown(line.text.slice(0, i));
      if (i >= line.text.length) window.clearInterval(id);
    }, 18);
    return () => window.clearInterval(id);
  }, [line]);
  // En los bocadillos compactos la flecha apunta a quien habla (elemento con data-speaker en la misma pantalla).
  const bubble = useRef<HTMLDivElement>(null);
  const speaker = line?.character;
  useLayoutEffect(() => {
    const el = bubble.current;
    if (!compact || !el || !speaker) return;
    const place = () => {
      const target = el.closest('.screen')?.querySelector(`[data-speaker="${speaker}"]`);
      if (!target) return el.style.removeProperty('--arrow-x');
      const b = el.getBoundingClientRect();
      const t = target.getBoundingClientRect();
      const x = Math.min(b.width - 18, Math.max(18, t.left + t.width / 2 - b.left));
      el.style.setProperty('--arrow-x', `${x}px`);
    };
    // El bocadillo crece mientras se escribe el texto (y está centrado): recolocar al cambiar de tamaño.
    const ro = new ResizeObserver(place);
    ro.observe(el);
    window.addEventListener('resize', place);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', place);
    };
  }, [compact, speaker]);
  if (!line) return null;
  return (
    <div className={`speech ${compact ? 'compact' : ''}`} ref={bubble}>
      <p className="sr-only" aria-live="polite">{`${CHARACTERS[line.character].name}: ${line.text}`}</p>
      <span className="speech-name" style={{ '--accent': CHARACTERS[line.character].accent } as CSSProperties} aria-hidden="true">
        {CHARACTERS[line.character].name}
      </span>
      <p aria-hidden="true">{shown || ' '}</p>
      {chorus && (
        <p className="speech-chorus">
          <b>{CHARACTERS[chorus.character].name}:</b> {chorus.text}
        </p>
      )}
    </div>
  );
}

export function Companion({ line, character, chorus, size = 170 }: { line: Line | null; character: CharacterId; chorus?: Line | null; size?: number }) {
  return (
    <div className="companion">
      <Speech line={line} chorus={chorus} />
      <Character id={character} expression={line?.expression ?? 'normal'} size={size} />
    </div>
  );
}

// ── Temporizador ─────────────────────────────────────────────
export function TimerRing({ remainingMs, totalMs }: { remainingMs: number; totalMs: number }) {
  const frac = Math.max(0, Math.min(1, remainingMs / totalMs));
  const secs = Math.ceil(remainingMs / 1000);
  const r = 26;
  const c = 2 * Math.PI * r;
  const danger = remainingMs <= 7000;
  return (
    <div className={`timer ${danger ? 'danger' : ''}`} role="timer" aria-label={`${secs} segundos`}>
      <span className="sr-only" aria-live="assertive">{secs === 10 || secs === 5 ? `Quedan ${secs} segundos` : ''}</span>
      <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
        <circle cx="32" cy="32" r={r} className="timer-track" />
        <circle cx="32" cy="32" r={r} className="timer-fill" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} transform="rotate(-90 32 32)" />
      </svg>
      <span className="timer-num">{secs}</span>
    </div>
  );
}

// ── Transición entre estancias ───────────────────────────────
export function PhaseCard({ phase, label }: { phase: Phase; label?: string }) {
  return (
    <div className="phase-card" role="status">
      <div className="door door-l" />
      <div className="door door-r" />
      <div className="phase-card-text">
        <span className="vhs-small">▶ PLAY {label ?? `FASE ${phase.index}/7`}</span>
        <strong>{phase.name}</strong>
        <em>{phase.subtitle}</em>
      </div>
    </div>
  );
}

// ── Emblemas de rango ────────────────────────────────────────
const GLYPHS: Record<string, ReactNode> = {
  tombstone: <path d="M30 78 V40 Q30 18 50 18 Q70 18 70 40 V78 Z M44 38 H56 M50 30 V54" />,
  candle: <path d="M42 80 V40 H58 V80 Z M50 40 V32 M50 30 Q44 22 50 12 Q56 22 50 30 Z" />,
  recorder: <path d="M24 34 H76 V70 H24 Z M38 52 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 M70 52 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 M40 62 H60" />,
  trap: <path d="M28 62 H72 V76 H28 Z M34 62 V52 H66 V62 M50 52 V40 M44 30 L50 40 L56 30 M38 24 L50 34 L62 24" />,
  eye: <path d="M16 50 Q50 18 84 50 Q50 82 16 50 Z M50 50 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0 M50 50 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0" />,
  ghost: <path d="M30 80 V44 Q30 18 50 18 Q70 18 70 44 V80 L63 72 L57 80 L50 72 L43 80 L37 72 Z M42 42 V48 M58 42 V48" />,
  mask: <path d="M26 30 Q50 20 74 30 Q76 62 50 82 Q24 62 26 30 Z M36 44 Q42 40 46 46 M54 46 Q58 40 64 44 M42 64 Q50 58 58 64" />,
  key: <path d="M50 30 m-14 0 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0 M50 44 V84 M50 66 H62 M50 76 H58" />,
};

export function RankEmblem({ rank, size = 120 }: { rank: Rank; size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="rank-emblem" aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill="#0d0b0b" stroke={rank.color} strokeWidth="3" />
      <circle cx="50" cy="50" r="40" fill="none" stroke={rank.color} strokeWidth="1" strokeDasharray="2 4" opacity="0.7" />
      <g fill="none" stroke={rank.color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        {GLYPHS[rank.glyph]}
      </g>
    </svg>
  );
}

// ── Iconos de packs ──────────────────────────────────────────
const PACK_ICONS: Record<string, string> = {
  film: '🎞️', vhs: '📼', gamepad: '🎮', tv: '📺', dice: '🎲', book: '📚', mask: '🎭', claw: '🦴', spiral: '🌀', axe: '🪓', door: '🚪',
  globe: '🌍', scroll: '📜', flask: '🧪', ball: '⚽', music: '🎵', clapper: '🎬', pan: '🍳', house: '🏠',
  castle: '🏰', toy: '🧸', dragon: '🐉', banana: '🍌', web: '🕸️', crown: '👑', palette: '🎨',
};
export const packIcon = (icon: string) => PACK_ICONS[icon] ?? '🕯️';

// ── Avisos de logros ─────────────────────────────────────────
export function AchievementToasts() {
  const [items, setItems] = useState<Array<Achievement & { key: number }>>([]);
  const seq = useRef(0);
  useEffect(
    () =>
      onAchievement((a) => {
        sfx('achievement');
        const key = ++seq.current;
        setItems((xs) => [...xs, { ...a, key }]);
        window.setTimeout(() => setItems((xs) => xs.filter((x) => x.key !== key)), 4800);
      }),
    [],
  );
  return (
    <div className="toasts" aria-live="polite">
      {items.map((a) => (
        <div key={a.key} className="toast">
          <span className="toast-icon">{a.icon}</span>
          <div>
            <small>LOGRO DESBLOQUEADO</small>
            <strong>{a.name}</strong>
            <span>{a.description}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Loading({ text = 'Abriendo la puerta…' }: { text?: string }) {
  return (
    <div className="loading" role="status">
      <span className="loading-dot" />
      {text}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="error-box" role="alert">
      <p>{message}</p>
      {onRetry && <Btn variant="ghost" onClick={onRetry}>Reintentar</Btn>}
    </div>
  );
}

// ── Pestañas accesibles (patrón ARIA: flechas, Inicio/Fin, foco itinerante) ──
export function Tabs<T extends string>({
  id,
  label,
  tabs,
  value,
  onChange,
  className = '',
}: {
  id: string;
  label: string;
  tabs: ReadonlyArray<readonly [T, string]>;
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const move = (i: number) => {
    const n = (i + tabs.length) % tabs.length;
    onChange(tabs[n]![0]);
    refs.current[n]?.focus();
  };
  const current = tabs.findIndex(([t]) => t === value);
  return (
    <div
      className={`tabs ${className}`}
      role="tablist"
      aria-label={label}
      onKeyDown={(e) => {
        const keys: Record<string, number> = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: tabs.length - 1 };
        if (e.key in keys) {
          e.preventDefault();
          move(keys[e.key]!);
        }
      }}
    >
      {tabs.map(([t, text], i) => (
        <button
          key={t}
          ref={(el) => {
            refs.current[i] = el;
          }}
          id={`${id}-tab-${t}`}
          role="tab"
          aria-selected={t === value}
          aria-controls={`${id}-panel`}
          tabIndex={t === value ? 0 : -1}
          onClick={() => onChange(t)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export function TabPanel({ id, value, children, className = '' }: { id: string; value: string; children: ReactNode; className?: string }) {
  return (
    <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${value}`} tabIndex={0} className={className}>
      {children}
    </div>
  );
}
