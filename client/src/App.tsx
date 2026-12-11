import { useCallback, useEffect, useRef, useState } from 'react';
import { EDITION_BY_ID, type CharacterId, type RunSummary } from '@hdp/shared';
import { AchievementToasts, Btn } from './components/ui';
import { Game } from './screens/Game';
import { Results } from './screens/Results';
import { About, Home, Onboarding } from './screens/Home';
import { Archive, Leaderboard, Packs, Settings, Stats } from './screens/Pages';
import { Multiplayer } from './screens/Multiplayer';
import { Admin } from './screens/Admin';
import { Skins } from './screens/Skins';
import { api, type ServerConfig } from './lib/api';
import { useProfile } from './lib/profile';
import { stopAmbience, unlockAudio } from './lib/audio';

function readHash() {
  const h = location.hash.replace(/^#/, '') || '/';
  return h.startsWith('/') ? h : '/' + h;
}

interface Finished {
  summary: RunSummary;
  character: CharacterId;
  from: string;
  packName?: string;
}

export function App() {
  const profile = useProfile();
  const [path, setPath] = useState(readHash);
  const [config, setConfig] = useState<ServerConfig | null>(null);
  const [finished, setFinished] = useState<Finished | null>(null);
  const [packNames, setPackNames] = useState<Record<string, string>>({});
  const [playKey, setPlayKey] = useState(0);

  useEffect(() => {
    const onHash = () => setPath(readHash());
    window.addEventListener('hashchange', onHash);
    api.config().then(setConfig).catch(() => undefined);
    api
      .packs('global')
      .then((ps) => setPackNames(Object.fromEntries(ps.map((p) => [p.id, p.name]))))
      .catch(() => undefined);
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Preferencias visuales globales
  useEffect(() => {
    const b = document.body.classList;
    b.toggle('reduced-motion', profile.settings.reducedMotion);
    b.toggle('high-contrast', profile.settings.highContrast);
    b.remove('vhs-0', 'vhs-1', 'vhs-2');
    b.add(`vhs-${profile.settings.vhs}`);
    b.remove('ed-terror', 'ed-clasica', 'ed-dibujos', 'ed-global');
    b.add(`ed-${profile.settings.edition}`);
    document.documentElement.style.setProperty('--text-scale', String((profile.settings.textSize ?? 100) / 100));
  }, [profile.settings]);

  const go = useCallback((p: string) => {
    if (readHash() === p) setPath(p);
    else location.hash = p;
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    if (!path.startsWith('/play') && !path.startsWith('/multi')) stopAmbience();
  }, [path]);

  // Al cambiar de pantalla, el foco va al título: los lectores de pantalla anuncian dónde estás
  // y el teclado no se queda en un botón que ya no existe. (No en la carga inicial ni en partida,
  // donde el foco lo toma la caja de respuesta.)
  const firstPath = useRef(true);
  useEffect(() => {
    if (firstPath.current) {
      firstPath.current = false;
      return;
    }
    if (path.startsWith('/play')) return;
    const id = window.setTimeout(() => {
      const h = document.querySelector<HTMLElement>('#main h1');
      if (h && !h.contains(document.activeElement)) {
        if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
        h.focus({ preventScroll: true });
      }
    }, 60);
    return () => window.clearTimeout(id);
  }, [path]);

  if (!profile.onboarded)
    return (
      <main id="main" className="app">
        <Onboarding onDone={() => go('/')} />
      </main>
    );

  const parts = path.split('/').filter(Boolean);
  const edIcon = EDITION_BY_ID[profile.settings.edition].icon;
  let screen: React.ReactNode;

  const onFinished = (from: string, packName?: string) => (summary: RunSummary, character: CharacterId) => {
    setFinished({ summary, character, from, packName });
    go('/results');
  };

  switch (parts[0]) {
    case 'play': {
      const mode = parts[1];
      if (mode === 'daily')
        screen = <Game key={`d${playKey}`} mode="daily" title={`${edIcon} Desafío #${config?.challengeNumber ?? ''}`} onExit={() => go('/')} onFinished={onFinished(path)} />;
      else if (mode === 'endless')
        screen = <Game key={`e${playKey}`} mode="endless" title={`${edIcon} Noche sin fin`} onExit={() => go('/')} onFinished={onFinished(path)} />;
      else if (mode === 'pack' && parts[2])
        screen = <Game key={`p${parts[2]}${playKey}`} mode="pack" packId={parts[2]} title={packNames[parts[2]] ?? 'Especialización'} onExit={() => go('/packs')} onFinished={onFinished(path, packNames[parts[2]])} />;
      else if (mode === 'archive' && parts[2])
        screen = <Game key={`a${parts[2]}${playKey}`} mode="archive" date={parts[2]} title={`Archivo · ${parts[2]}`} onExit={() => go('/archive')} onFinished={onFinished(path)} />;
      else screen = <NotFound go={go} />;
      break;
    }
    case 'results':
      screen = finished ? (
        <Results
          summary={finished.summary}
          character={finished.character}
          packName={finished.packName}
          onHome={() => go('/')}
          onAgain={
            finished.summary.mode === 'daily'
              ? undefined
              : () => {
                  setPlayKey((k) => k + 1);
                  go(finished.from);
                }
          }
          onBoard={finished.summary.mode === 'daily' || finished.summary.mode === 'endless' ? () => go('/board') : undefined}
        />
      ) : (
        <NotFound go={go} />
      );
      break;
    case 'multi':
      screen = <Multiplayer key={parts[1] ? 'join' : 'menu'} go={go} code={parts[1]} />;
      break;
    case 'archive':
      screen = <Archive go={go} />;
      break;
    case 'packs':
      screen = <Packs go={go} />;
      break;
    case 'board':
      screen = <Leaderboard go={go} />;
      break;
    case 'stats':
      screen = <Stats go={go} />;
      break;
    case 'skins':
      screen = <Skins go={go} />;
      break;
    case 'settings':
      screen = <Settings go={go} adminEnabled={!!config?.adminEnabled} />;
      break;
    case 'about':
      screen = <About onBack={() => go('/')} />;
      break;
    case 'admin':
      screen = <Admin go={go} />;
      break;
    case undefined:
      screen = <Home go={go} config={config} />;
      break;
    default:
      screen = <NotFound go={go} />;
  }

  return (
    <>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.querySelector<HTMLElement>('#main h1, #main')?.focus(); }}>
        Saltar al contenido
      </a>
      <main id="main" className="app" tabIndex={-1}>
        {screen}
      </main>
      <div className="atmos" aria-hidden="true">
        <div className="grain" />
        <div className="scanlines" />
        <div className="vignette" />
      </div>
      <AchievementToasts />
    </>
  );
}

function NotFound({ go }: { go: (p: string) => void }) {
  return (
    <div className="screen page">
      <div className="card paper narrow">
        <h1 className="prose-title" tabIndex={-1}>Esta puerta no lleva a ninguna parte</h1>
        <p>O quizá sí, pero no te conviene.</p>
        <Btn onClick={() => go('/')}>Volver al vestíbulo</Btn>
      </div>
    </div>
  );
}
