import { useEffect, useState } from 'react';
import { CHARACTER_IDS, RANKS, RARITY_TIERS, rankFor, type CharacterId, type LeaderboardEntry, type PackInfo } from '@hdp/shared';
import { Character } from '../components/Character';
import { Btn, EditionPicker, ErrorBox, Loading, RankEmblem, TabPanel, Tabs, TopBar, packIcon } from '../components/ui';
import { api, type ArchiveItem } from '../lib/api';
import { ACHIEVEMENTS } from '../lib/achievements';
import { CHARACTERS } from '../lib/dialogue';
import { averageScore, resetProfile, updateProfile, useProfile, type TextSize } from '../lib/profile';
import { applyVolumes, sfx } from '../lib/audio';

type Go = (path: string) => void;

function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    setError(null);
    fn()
      .then((d) => alive && setData(d))
      .catch((e: Error) => alive && setError(e.message || 'Error de conexión'));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  return { data, error, reload: () => setN((x) => x + 1) };
}

const fmtDate = (d: string) =>
  new Date(d + 'T12:00:00Z').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

// ── Archivo del terror ───────────────────────────────────────
export function Archive({ go }: { go: Go }) {
  const edition = useProfile().settings.edition;
  const { data, error, reload } = useLoad(api.archive, [edition]);
  const [board, setBoard] = useState<string | null>(null);
  return (
    <div className="screen page">
      <TopBar title={edition === 'terror' ? 'Archivo del terror' : 'Archivo'} onBack={() => go('/')} />
      <EditionPicker />
      <p className="page-intro">
        Cintas de desafíos anteriores. Rejugarlas no cuenta para la clasificación de aquel día (sería hacer trampa con
        las respuestas ya vistas), pero queda tu mejor marca.
      </p>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!data && !error && <Loading text="Rebobinando cintas…" />}
      {data && data.length === 0 && <p className="empty">Todavía no hay desafíos pasados. Vuelve mañana.</p>}
      <div className="tapes">
        {data
          ?.slice()
          .reverse()
          .map((a: ArchiveItem) => (
            <article key={a.date} className="tape">
              <div className="tape-label">
                <span className="vhs-small">#{a.challengeNumber}</span>
                <strong>{fmtDate(a.date)}</strong>
              </div>
              <dl>
                <div><dt>Jugadores</dt><dd>{a.players}</dd></div>
                <div><dt>Récord</dt><dd>{a.players ? a.best : '—'}</dd></div>
                <div><dt>Media</dt><dd>{a.players ? a.average : '—'}</dd></div>
                <div><dt>Tú</dt><dd>{a.yourScore ?? (a.yourReplayBest !== null ? `${a.yourReplayBest}*` : '—')}</dd></div>
              </dl>
              <div className="tape-actions">
                <Btn variant="paper" onClick={() => go(`/play/archive/${a.date}`)}>{a.yourReplayBest !== null || a.yourScore !== null ? 'Rejugar' : 'Jugar'}</Btn>
                <button className="link" onClick={() => setBoard(board === a.date ? null : a.date)} disabled={!a.players}>
                  {board === a.date ? 'Ocultar' : 'Clasificación'}
                </button>
              </div>
              {board === a.date && <DailyBoard date={a.date} compact />}
            </article>
          ))}
      </div>
      {data && data.some((a) => a.yourReplayBest !== null && a.yourScore === null) && <p className="muted small">* mejor puntuación rejugando.</p>}
    </div>
  );
}

// ── Especializaciones ────────────────────────────────────────
export function Packs({ go }: { go: Go }) {
  const profile = useProfile();
  const { data, error, reload } = useLoad(() => api.packs(), [profile.settings.edition]);
  const bestByPack = new Map<string, number>();
  for (const h of profile.history) if (h.mode === 'pack' && h.packId) bestByPack.set(h.packId, Math.max(bestByPack.get(h.packId) ?? 0, h.score));
  return (
    <div className="screen page">
      <TopBar title="Especializaciones" onBack={() => go('/')} />
      <EditionPicker />
      <p className="page-intro">Siete preguntas de un mismo tema, elegidas al azar del pack. Sin clasificación: solo tu récord.</p>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      <div className="packs">
        {data?.map((p: PackInfo & { questions: number }) => (
          <button key={p.id} className="pack" onClick={() => go(`/play/pack/${p.id}`)} disabled={p.questions < 7}>
            <span className="pack-icon" aria-hidden="true">{packIcon(p.icon)}</span>
            <strong>{p.name}</strong>
            <span>{p.description}</span>
            <small>
              {p.questions} preguntas{bestByPack.has(p.id) ? ` · récord ${bestByPack.get(p.id)}` : ''}
              {p.questions < 7 ? ' · necesita al menos 7' : ''}
            </small>
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Clasificaciones ──────────────────────────────────────────
function BoardList({ entries, empty }: { entries: LeaderboardEntry[]; empty: string }) {
  if (!entries.length) return <p className="empty">{empty}</p>;
  return (
    <ol className="board">
      {entries.map((e, i) => (
        <li key={i} className={e.isYou ? 'you' : ''}>
          <span className="pos">{i + 1}</span>
          <Character id={e.character} size={34} expression={i === 0 ? 'celebrando' : 'normal'} animate={false} />
          <span className="who">{e.name}{e.isYou ? ' (tú)' : ''}</span>
          <b>{e.score}</b>
        </li>
      ))}
    </ol>
  );
}

function DailyBoard({ date, compact }: { date?: string; compact?: boolean }) {
  const edition = useProfile().settings.edition;
  const { data, error, reload } = useLoad(() => api.dailyBoard(date), [date, edition]);
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading text="Consultando el registro…" />;
  return (
    <div className={compact ? 'board-compact' : ''}>
      {!compact && (
        <p className="muted small">
          Desafío #{data.challengeNumber} · {data.players} {data.players === 1 ? 'persona' : 'personas'} · media {data.average}
        </p>
      )}
      <BoardList entries={data.entries} empty="Nadie ha terminado este desafío todavía. Puedes ser la primera víctima." />
    </div>
  );
}

export function Leaderboard({ go }: { go: Go }) {
  const [tab, setTab] = useState<'daily' | 'endless'>('daily');
  const edition = useProfile().settings.edition;
  const endless = useLoad(api.endlessBoard, [edition]);
  return (
    <div className="screen page">
      <TopBar title="Clasificaciones" onBack={() => go('/')} />
      <EditionPicker />
      <Tabs
        id="board"
        label="Clasificación"
        tabs={[
          ['daily', 'Habitación de hoy'],
          ['endless', 'Noche sin fin'],
        ] as const}
        value={tab}
        onChange={setTab}
      />
      <TabPanel id="board" value={tab} className="card paper">
        {tab === 'daily' && <DailyBoard />}
        {tab === 'endless' &&
          (endless.error ? (
            <ErrorBox message={endless.error} onRetry={endless.reload} />
          ) : !endless.data ? (
            <Loading />
          ) : (
            <BoardList entries={endless.data.entries} empty="Nadie ha bajado todavía. La noche espera." />
          ))}
        <p className="muted small">Solo partidas reales registradas en este servidor. Las puntuaciones las calcula el servidor.</p>
      </TabPanel>
    </div>
  );
}

// ── Estadísticas, logros e historial ─────────────────────────
export function Stats({ go }: { go: Go }) {
  const p = useProfile();
  const s = p.stats;
  const valid = s.answersTotal ? Math.round((s.answersValid / s.answersTotal) * 100) : 0;
  const totalRare = RARITY_TIERS.reduce((a, t) => a + (s.rarity[t.id] ?? 0), 0);
  const dailyBest = s.byMode.daily?.best ?? 0;
  const unlocked = ACHIEVEMENTS.filter((a) => p.achievements[a.id]).length;
  return (
    <div className="screen page">
      <TopBar title="Estadísticas" onBack={() => go('/')} />
      <div className="stats-grid">
        <section className="card paper">
          <h2 className="h3">Expediente de {p.name || 'Anónimo'}</h2>
          <div className="kpis">
            <div><b>{s.gamesPlayed}</b><span>Partidas</span></div>
            <div><b>{dailyBest}</b><span>Récord diario</span></div>
            <div><b>{averageScore(p)}</b><span>Media por partida</span></div>
            <div><b>{s.dailyStreak}</b><span>Racha diaria (máx. {s.bestStreak})</span></div>
            <div><b>{valid}%</b><span>Respuestas válidas</span></div>
            <div><b>{s.endlessBestDepth}</b><span>Profundidad máx.</span></div>
            <div><b>{s.multiWins}</b><span>Victorias multijugador</span></div>
            <div><b>{unlocked}/{ACHIEVEMENTS.length}</b><span>Logros</span></div>
          </div>
          <h3 className="h4">Rarezas conseguidas</h3>
          <div className="rarity-bars">
            {RARITY_TIERS.map((t) => {
              const n = s.rarity[t.id] ?? 0;
              return (
                <div key={t.id} className="rarity-bar">
                  <span>{t.name}</span>
                  <i style={{ width: `${totalRare ? (n / totalRare) * 100 : 0}%`, background: t.color }} />
                  <b>{n}</b>
                </div>
              );
            })}
          </div>
          <h3 className="h4">Rango de tu récord diario</h3>
          <div className="rank-row">
            {RANKS.map((r) => (
              <div key={r.id} className={`rank-mini ${rankFor(dailyBest).id === r.id ? 'on' : dailyBest >= r.min ? 'past' : ''}`} title={`${r.name} (${r.min}+)`}>
                <RankEmblem rank={r} size={44} />
                <small>{r.min}</small>
              </div>
            ))}
          </div>
        </section>

        <section className="card paper">
          <h2 className="h3">Logros</h2>
          <ul className="achievements" tabIndex={0} aria-label="Logros (lista desplazable)">
            {ACHIEVEMENTS.map((a) => {
              const got = !!p.achievements[a.id];
              const hidden = a.secret && !got;
              return (
                <li key={a.id} className={got ? 'got' : ''}>
                  <span className="ach-icon" aria-hidden="true">{hidden ? '❓' : a.icon}</span>
                  <div>
                    <strong>
                      {hidden ? 'Secreto' : a.name}
                      <span className="sr-only">{got ? ' (conseguido)' : ' (sin conseguir)'}</span>
                    </strong>
                    <span>{hidden ? 'Algo en la habitación no está donde debería…' : a.description}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card paper">
          <h2 className="h3">Historial</h2>
          {!p.history.length && <p className="empty">Aún no hay partidas. La habitación te espera.</p>}
          <ul className="history">
            {p.history.slice(0, 30).map((h) => (
              <li key={h.runId}>
                <Character id={h.character} size={32} animate={false} />
                <div>
                  <strong>
                    {h.mode === 'daily' ? `Diario #${h.challengeNumber}` : h.mode === 'endless' ? 'Noche sin fin' : h.mode === 'archive' ? `Archivo #${h.challengeNumber}` : h.mode === 'pack' ? `Pack ${h.packId}` : 'Multijugador'}
                  </strong>
                  <span>
                    {new Date(h.ts).toLocaleDateString('es-ES')} · {h.questions} preguntas
                    {h.best ? ` · mejor: «${h.best.answer}» (${h.best.points})` : ''}
                  </span>
                </div>
                <b>{h.score}</b>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

// ── Ajustes ──────────────────────────────────────────────────
export function Settings({ go, adminEnabled }: { go: Go; adminEnabled: boolean }) {
  const p = useProfile();
  const [name, setName] = useState(p.name);
  const [saved, setSaved] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const set = <K extends keyof typeof p.settings>(k: K, v: (typeof p.settings)[K]) =>
    updateProfile((d) => {
      d.settings[k] = v;
    });
    applyVolumes();

  async function saveIdentity(fav: CharacterId = p.favorite) {
    const clean = name.trim().slice(0, 16) || 'Anónimo';
    updateProfile((d) => {
      d.name = clean;
      d.favorite = fav;
    });
    try {
      await api.updateMe(clean, fav);
      setSaved('Guardado.');
    } catch {
      setSaved('Guardado en este dispositivo (el servidor no respondió).');
    }
  }

  return (
    <div className="screen page">
      <TopBar title="Ajustes" onBack={() => go('/')} />
      <div className="settings card paper">
        <section>
          <h2 className="h3">Identidad</h2>
          <label className="field">
            <span>Alias (visible en clasificaciones)</span>
            <div className="row">
              <input value={name} maxLength={16} onChange={(e) => setName(e.target.value)} />
              <Btn variant="paper" onClick={() => void saveIdentity()}>Guardar</Btn>
            </div>
          </label>
          <span className="field-label">Protagonista favorito</span>
          <div className="pick-row small">
            {CHARACTER_IDS.map((c) => (
              <button
                key={c}
                className={`pick-char ${p.favorite === c ? 'on' : ''}`}
                style={{ ['--accent' as string]: CHARACTERS[c].accent }}
                onClick={() => {
                  sfx('click');
                  void saveIdentity(c);
                }}
                aria-pressed={p.favorite === c}
              >
                <Character id={c} size={64} expression={p.favorite === c ? 'feliz' : 'normal'} animate={false} />
                <strong>{CHARACTERS[c].name}</strong>
              </button>
            ))}
          </div>
          <p className="muted small">{CHARACTERS[p.favorite].bio}</p>
          {saved && <p className="muted small" role="status">{saved}</p>}
        </section>

        <section>
          <h2 className="h3">Sonido</h2>
          <Toggle label="Efectos y ambiente" checked={p.settings.sound} onChange={(v) => set('sound', v)} />
          <Volume label="Volumen de efectos" value={p.settings.sfxVolume} disabled={!p.settings.sound} onChange={(v) => set('sfxVolume', v)} onCommit={() => sfx('good')} />
          <Volume label="Volumen del ambiente" value={p.settings.ambienceVolume} disabled={!p.settings.sound} onChange={(v) => set('ambienceVolume', v)} />
          <Toggle label="Música (caja de música)" checked={p.settings.music} onChange={(v) => set('music', v)} />
          <Volume label="Volumen de la música" value={p.settings.musicVolume} disabled={!p.settings.music} onChange={(v) => set('musicVolume', v)} />
          <p className="muted small">El ambiente cambia en cada estancia de la partida.</p>
        </section>

        <section>
          <h2 className="h3">Imagen y accesibilidad</h2>
          <fieldset className="text-size">
            <legend className="field-label">Tamaño del texto</legend>
            <div className="seg">
              {([
                [100, 'Normal'],
                [115, 'Grande'],
                [130, 'Muy grande'],
                [150, 'Enorme'],
              ] as Array<[TextSize, string]>).map(([v, label]) => (
                <label key={v} className={p.settings.textSize === v ? 'on' : ''}>
                  <input type="radio" name="text-size" value={v} checked={p.settings.textSize === v} onChange={() => set('textSize', v)} />
                  <span style={{ fontSize: `${v / 100}em` }}>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="field">
            <span>Efecto VHS</span>
            <select value={p.settings.vhs} onChange={(e) => set('vhs', Number(e.target.value) as 0 | 1 | 2)}>
              <option value={0}>Apagado</option>
              <option value={1}>Sutil</option>
              <option value={2}>Cinta gastada</option>
            </select>
          </label>
          <Toggle label="Reducir movimiento y destellos" checked={p.settings.reducedMotion} onChange={(v) => set('reducedMotion', v)} />
          <Toggle label="Alto contraste" checked={p.settings.highContrast} onChange={(v) => set('highContrast', v)} />
        </section>

        <section>
          <h2 className="h3">Datos</h2>
          <p className="muted small">
            Tu progreso vive en este navegador (localStorage). Si lo borras, tu historial local desaparece; las partidas
            ya registradas en el servidor siguen contando en las clasificaciones.
          </p>
          {!confirmReset ? (
            <Btn variant="danger" onClick={() => setConfirmReset(true)}>Borrar mi progreso local</Btn>
          ) : (
            <div className="row">
              <Btn
                variant="danger"
                onClick={() => {
                  resetProfile();
                  go('/');
                  window.location.reload();
                }}
              >
                Sí, borrarlo todo
              </Btn>
              <Btn variant="ghost" onClick={() => setConfirmReset(false)}>Cancelar</Btn>
            </div>
          )}
        </section>

        {adminEnabled && (
          <section>
            <h2 className="h3">Administración</h2>
            <Btn variant="ghost" onClick={() => go('/admin')}>Panel privado</Btn>
          </section>
        )}
      </div>
    </div>
  );
}

function Volume({ label, value, disabled, onChange, onCommit }: { label: string; value: number; disabled?: boolean; onChange: (v: number) => void; onCommit?: () => void }) {
  return (
    <label className={`field volume ${disabled ? 'is-disabled' : ''}`}>
      <span>
        {label} <span className="volume-value" aria-hidden="true">{value}%</span>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
        aria-valuetext={`${value} %`}
      />
    </label>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle-ui" aria-hidden="true" />
      <span>{label}</span>
    </label>
  );
}
