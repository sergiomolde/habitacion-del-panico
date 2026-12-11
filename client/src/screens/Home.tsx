import { useEffect, useState, type FormEvent } from 'react';
import { CHARACTER_IDS, type CharacterId } from '@hdp/shared';
import { Character } from '../components/Character';
import { Room } from '../components/Room';
import { Btn, EditionPicker, Logo, Speech } from '../components/ui';
import { api, type DailyStatus, type ServerConfig } from '../lib/api';
import { fmtCountdown, msUntilMidnightMadrid } from '../lib/clock';
import { CHARACTERS, say, type Line } from '../lib/dialogue';
import { discoverSecret } from '../lib/achievements';
import { getProfile, updateProfile, useProfile } from '../lib/profile';
import { sfx, unlockAudio } from '../lib/audio';

// ── Primera visita ───────────────────────────────────────────
export function Onboarding({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('');
  const [pick, setPick] = useState<CharacterId>('sergio');
  const [line, setLine] = useState<Line>(() => say('sergio', 'first_visit', { name: 'desconocido' }));

  function choose(c: CharacterId) {
    setPick(c);
    setLine(say(c, 'first_visit', { name: name.trim() || 'desconocido' }));
    sfx('click');
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    unlockAudio();
    const clean = name.trim().slice(0, 16) || 'Anónimo';
    updateProfile((p) => {
      p.name = clean;
      p.favorite = pick;
      p.onboarded = true;
    });
    void api.updateMe(clean, pick).catch(() => undefined);
    sfx('door');
    onDone();
  }

  return (
    <div className="screen onboarding">
      <Room phase={1} dim />
      <form className="card paper onboarding-card" onSubmit={submit}>
        <Logo size="sm" />
        <p className="lead">
          Hay una habitación. Siete preguntas. Y un jurado que premia lo que nadie más se atreve a contestar.
        </p>
        <label className="field">
          <span>¿Cómo te llamamos en el expediente?</span>
          <input value={name} onChange={(e) => setName(e.target.value.slice(0, 16))} placeholder="Tu nombre o alias" maxLength={16} autoFocus />
        </label>
        <fieldset className="pick">
          <legend>Elige quién te acompaña</legend>
          <div className="pick-row">
            {CHARACTER_IDS.map((c) => (
              <button
                type="button"
                key={c}
                className={`pick-char ${pick === c ? 'on' : ''}`}
                data-speaker={c}
                style={{ ['--accent' as string]: CHARACTERS[c].accent }}
                onClick={() => choose(c)}
                aria-pressed={pick === c}
              >
                <Character id={c} expression={pick === c ? 'feliz' : 'normal'} size={90} />
                <strong>{CHARACTERS[c].name}</strong>
                <small>{CHARACTERS[c].role}</small>
              </button>
            ))}
          </div>
        </fieldset>
        <Speech line={line} compact />
        <p className="muted small">
          Sin registro: tu progreso se guarda en este navegador. El servidor solo conoce un identificador anónimo y tu alias.
        </p>
        <Btn type="submit">Entrar en la habitación</Btn>
      </form>
    </div>
  );
}

// ── Vestíbulo ────────────────────────────────────────────────
const PACKS_HINT = {
  terror: 'Packs temáticos: cine, videojuegos, criaturas, absurdo…',
  clasica: 'Packs temáticos: geografía, historia, ciencia, deportes…',
  dibujos: 'Packs temáticos: Disney, Pixar, DreamWorks, series…',
  global: 'Todos los packs de todas las versiones.',
} as const;
type Go = (path: string) => void;

export function Home({ go, config }: { go: Go; config: ServerConfig | null }) {
  const profile = useProfile();
  const [daily, setDaily] = useState<DailyStatus | null>(null);
  const [countdown, setCountdown] = useState(msUntilMidnightMadrid());
  const [line, setLine] = useState<Line | null>(null);
  const [offline, setOffline] = useState(false);

  const edition = profile.settings.edition;
  useEffect(() => {
    setDaily(null);
    api
      .dailyStatus()
      .then((d) => {
        setDaily(d);
        setOffline(false);
      })
      .catch(() => setOffline(true));
  }, [edition]);

  useEffect(() => {
    const id = window.setInterval(() => setCountdown(msUntilMidnightMadrid()), 1000);
    const p = getProfile();
    setLine(say(p.favorite, p.stats.gamesPlayed ? 'welcome_back' : 'idle', { name: p.name || 'tú' }));
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (countdown < 1500) {
      // Medianoche en Madrid: nuevo desafío
      const t = window.setTimeout(() => api.dailyStatus().then(setDaily).catch(() => undefined), 2500);
      return () => window.clearTimeout(t);
    }
  }, [countdown]);

  const fav = profile.favorite;
  /** Un clic en el reparto elige a ese personaje como el tuyo (lo mismo que en Ajustes). */
  const chooseCharacter = (c: CharacterId) => {
    sfx('click');
    if (c === fav) {
      setLine(say(c, 'idle', { name: profile.name || 'tú' }));
      return;
    }
    updateProfile((d) => {
      d.favorite = c;
    });
    void api.updateMe(profile.name || 'Anónimo', c).catch(() => undefined);
    setLine(say(c, 'first_visit', { name: profile.name || 'desconocido' }));
  };

  const dailyLabel = !daily
    ? 'Habitación diaria'
    : daily.played
      ? `Hecho: ${daily.score} pts`
      : daily.inProgress
        ? 'Continuar el desafío'
        : `Desafío #${daily.challengeNumber}`;

  return (
    <div className="screen home">
      <Room phase={1} dim onSecret={(id) => discoverSecret(id) && setLine(say(fav, 'secret'))} />
      <div className="home-inner">
        <div className="home-top">
          <span className="rec">● REC</span>
          <span className="vhs-small">
            {config ? `DESAFÍO #${config.challengeNumber}` : '—'} · {profile.name || 'ANÓNIMO'}
          </span>
          <button className="icon-btn" onClick={() => go('/settings')} aria-label="Ajustes">⚙</button>
        </div>

        <Logo />
        <EditionPicker />

        <div className="cast" role="group" aria-label="Elige tu personaje">
          {(['roberto', 'natalia', 'sergio', 'nybu', 'eric'] as CharacterId[]).map((c) => (
            <button
              key={c}
              className={`cast-member ${c === fav ? 'fav' : ''}`}
              data-speaker={c}
              onClick={() => chooseCharacter(c)}
              aria-pressed={c === fav}
              aria-label={`${CHARACTERS[c].name}${c === fav ? ', tu personaje' : ''}: ${CHARACTERS[c].role}`}
              title={c === fav ? undefined : `Jugar con ${CHARACTERS[c].name}`}
              style={{ ['--accent' as string]: CHARACTERS[c].accent }}
            >
              <Character id={c} expression={line?.character === c ? line.expression : 'normal'} size={c === 'sergio' ? 150 : 128} />
              <span>{CHARACTERS[c].name}</span>
              {c === fav && <> <small className="cast-tag" aria-hidden="true">Tu personaje</small></>}
            </button>
          ))}
        </div>
        <p className="cast-hint">Pulsa a otro protagonista para jugar con él</p>
        <div className="home-speech">
          <Speech line={line} compact />
        </div>

        <div className="home-play">
          <Btn
            className="btn-xl"
            onClick={() => (daily?.played ? go('/board') : go('/play/daily'))}
            disabled={offline}
          >
            {daily?.played ? 'Ver clasificación de hoy' : 'JUGAR'}
          </Btn>
          <span className="muted small">
            {offline
              ? 'No hay conexión con el servidor de la habitación.'
              : `${dailyLabel} · nuevo desafío en ${fmtCountdown(countdown)}`}
          </span>
        </div>

        <nav className="modes" aria-label="Modos de juego">
          <ModeCard icon="🚪" title="Habitación diaria" text="7 preguntas, 25 segundos. Igual para todo el mundo. Una vez al día." onClick={() => go(daily?.played ? '/board' : '/play/daily')} badge={daily?.played ? 'HECHO' : `#${daily?.challengeNumber ?? ''}`} />
          <ModeCard icon="🌙" title="Noche sin fin" text="Tres velas. Cada fallo apaga una. ¿Hasta dónde bajas?" onClick={() => go('/play/endless')} badge={profile.stats.endlessBestDepth ? `MÁX ${profile.stats.endlessBestDepth}` : undefined} />
          <ModeCard icon="👥" title="Multijugador" text="Habitación privada con código. Mismas preguntas, mismo reloj." onClick={() => go('/multi')} />
          <ModeCard icon="📼" title={edition === 'terror' ? 'Archivo del terror' : 'Archivo'} text="Rejuega desafíos pasados y compara con quien estuvo allí." onClick={() => go('/archive')} />
          <ModeCard icon="🎓" title="Especializaciones" text={PACKS_HINT[edition]} onClick={() => go('/packs')} />
        </nav>

        <nav className="home-links" aria-label="Más">
          <button onClick={() => go('/skins')}>Camerino (aspectos)</button>
          <button onClick={() => go('/stats')}>Estadísticas y logros</button>
          <button onClick={() => go('/board')}>Clasificaciones</button>
          <button onClick={() => go('/settings')}>Ajustes</button>
          <button onClick={() => go('/about')}>Cómo se juega</button>
        </nav>

        {config && !config.aiEnabled && (
          <p className="notice small">
            Jurado IA no configurado en este servidor: las respuestas las evalúa un juez local más limitado.
          </p>
        )}
      </div>
    </div>
  );
}

function ModeCard({ icon, title, text, onClick, badge }: { icon: string; title: string; text: string; onClick: () => void; badge?: string }) {
  return (
    <button className="mode-card" onClick={() => { sfx('click'); onClick(); }}>
      <span className="mode-icon" aria-hidden="true">{icon}</span>
      <strong>{title}</strong>
      <span>{text}</span>
      {badge && <em className="mode-badge">{badge}</em>}
    </button>
  );
}

// ── Cómo se juega ────────────────────────────────────────────
export function About({ onBack }: { onBack: () => void }) {
  return (
    <div className="screen page">
      <div className="card paper prose">
        <h1 className="prose-title" tabIndex={-1}>Cómo se juega</h1>
        <p>
          Cada pregunta es abierta: no hay opciones. Escribe lo que quieras en 25 segundos. Un jurado de IA comprueba que tu
          respuesta sea válida (que conteste a la pregunta, aunque sea con humor) y decide <strong>lo rara que es</strong>:
          cuanto menos gente lo diría, más puntos.
        </p>
        <ul className="rarity-table">
          <li><b>10</b> Víctima fácil — lo primero que diría cualquiera.</li>
          <li><b>20</b> Sospechoso habitual — muy común.</li>
          <li><b>40</b> Superviviente — válida y poco evidente.</li>
          <li><b>60</b> Expediente secreto — rara y con criterio.</li>
          <li><b>85</b> Fuera de la realidad — casi nadie lo pensaría.</li>
          <li><b>100</b> Habitante de la habitación — única y brillante.</li>
        </ul>
        <p>
          Las respuestas vacías, incoherentes, fuera de tema, ofensivas o que intentan engañar al jurado valen 0. En las
          preguntas objetivas (las que tienen respuestas verdaderas) solo puntúan las correctas: cuanto menos obvia, mejor.
        </p>
        <p>
          Además del criterio de la IA, el servidor mide cuánta gente ha dado realmente cada respuesta. Con suficientes
          partidas, la rareza observada se combina con la del jurado. Si crees que el jurado se ha equivocado, puedes
          recurrir: una persona lo revisará.
        </p>
        <p>
          Rangos al final de cada partida de 7 preguntas: de <em>Primera víctima</em> (0) a <em>Dueño de la habitación</em> (700).
          Y hay secretos. Bastantes.
        </p>
        <p>
          Hay cuatro versiones, cada una con su desafío diario, su Noche sin fin, sus packs y sus clasificaciones:
          <strong> Terror</strong> (la original), <strong>Clásica</strong> (cultura general), <strong>Dibujos animados</strong> y
          <strong> Global</strong>, que mezcla preguntas de las otras tres. Se elige en el vestíbulo.
        </p>
        <Btn onClick={onBack}>Entendido</Btn>
      </div>
    </div>
  );
}
