import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  MAX_ANSWER_LENGTH,
  PHASES_BY_EDITION,
  QUESTION_TYPE_LABEL,
  RARITY_BY_ID,
  SECONDS_PER_QUESTION,
  phaseForQuestion,
  type CharacterId,
  type GameMode,
  type Phase,
  type RunStartResponse,
  type RunSummary,
  type ServedQuestion,
  type Verdict,
} from '@hdp/shared';
import { Room } from '../components/Room';
import { Btn, Companion, ErrorBox, Loading, PhaseCard, TimerRing } from '../components/ui';
import { api, ApiError } from '../lib/api';
import { serverNow } from '../lib/clock';
import { chorus, eventForPoints, say, type Line } from '../lib/dialogue';
import { checkAnswer, discoverSecret, unlock } from '../lib/achievements';
import { setAmbience, setDanger, setThinking, sfx, stopAmbience } from '../lib/audio';
import { getProfile, useProfile } from '../lib/profile';

type Stage = 'starting' | 'transition' | 'question' | 'judging' | 'verdict' | 'finishing' | 'error';

export interface GameProps {
  mode: Exclude<GameMode, 'multi'>;
  packId?: string;
  date?: string;
  title: string;
  onExit: () => void;
  onFinished: (summary: RunSummary, character: CharacterId) => void;
}

const QUESTION_MS = SECONDS_PER_QUESTION * 1000;

export function Game({ mode, packId, date, title, onExit, onFinished }: GameProps) {
  const profile = useProfile();
  const character = profile.favorite;
  const [stage, setStage] = useState<Stage>('starting');
  const [run, setRun] = useState<RunStartResponse | null>(null);
  const [served, setServed] = useState<ServedQuestion | null>(null);
  const [phase, setPhase] = useState<Phase>(PHASES_BY_EDITION[profile.settings.edition][0]!);
  const [answer, setAnswer] = useState('');
  const [verdict, setVerdict] = useState<(Verdict & { elapsedMs?: number }) | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const [remaining, setRemaining] = useState(QUESTION_MS);
  const [line, setLine] = useState<Line | null>(null);
  const [chorusLine, setChorusLine] = useState<Line | null>(null);
  const [flash, setFlash] = useState<'good' | 'bad' | 'great' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<Array<{ points: number; valid: boolean; rarity: string }>>([]);
  const [phoneRinging, setPhoneRinging] = useState(false);
  const [appealed, setAppealed] = useState(false);
  const [shadow, setShadow] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const timeoutSent = useRef(false);
  const dangerOn = useRef(false);
  const name = profile.name || 'tú';

  const speak = useCallback(
    (ev: Parameters<typeof say>[1], vars: Record<string, string | number> = {}) => {
      const l = say(character, ev, { name, ...vars });
      setLine(l);
      setChorusLine(chorus(character, ev));
      return l;
    },
    [character, name],
  );

  // ── Arranque ──
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await api.startRun(mode, character, { packId, date });
        if (cancelled) return;
        setRun(r);
        setLives(r.lives);
        speak('game_start');
        await advance(r, 0, null);
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof ApiError ? e.message : 'No se pudo abrir la habitación. ¿Hay conexión?');
        setStage('error');
      }
    })();
    return () => {
      cancelled = true;
      setDanger(false);
      stopAmbience();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Muestra la transición de estancia si cambia y pide la siguiente pregunta al servidor. */
  const advance = useCallback(
    async (r: RunStartResponse, nextIndex: number, prevPhase: Phase | null) => {
      const expected = phaseForQuestion(nextIndex, r.total ?? 999, r.edition);
      if (!prevPhase || expected.index !== prevPhase.index) {
        setPhase(expected);
        setStage('transition');
        sfx('door');
        setAmbience(expected);
        if (prevPhase) speak('phase_enter');
        await new Promise((res) => setTimeout(res, getProfile().settings.reducedMotion ? 600 : 1900));
      }
      try {
        const q = await api.next(r.runId);
        setServed(q);
        setPhase(q.phase);
        setAnswer('');
        setVerdict(null);
        setAppealed(false);
        timeoutSent.current = false;
        dangerOn.current = false;
        setStage('question');
        setTimeout(() => inputRef.current?.focus(), 50);
        // Eventos sorpresa
        const roll = Math.random();
        if (roll < 0.08) {
          setPhoneRinging(true);
          sfx('phone');
          setTimeout(() => setPhoneRinging(false), 7000);
        } else if (roll < 0.18) {
          setShadow(true);
          setTimeout(() => setShadow(false), 2600);
        }
      } catch (e) {
        if (e instanceof ApiError && e.status === 409) {
          await finish(r);
          return;
        }
        setError(e instanceof ApiError ? e.message : 'Se ha perdido la conexión con la habitación.');
        setStage('error');
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [speak],
  );

  // ── Reloj ──
  useEffect(() => {
    if (stage !== 'question' || !served) return;
    const tick = () => {
      const left = served.deadline - serverNow();
      setRemaining(Math.max(0, left));
      if (left <= 7000 && !dangerOn.current) {
        dangerOn.current = true;
        setDanger(true);
        speak('time_low');
      }
      if (left <= 3000 && left > 0 && Math.floor(left / 1000) !== Math.floor((left + 120) / 1000)) sfx('tick');
      if (left <= 0 && !timeoutSent.current) {
        timeoutSent.current = true;
        void handleTimeout();
      }
    };
    tick();
    const id = window.setInterval(tick, 120);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, served]);

  const applyResult = useCallback(
    (v: Verdict & { elapsedMs?: number }, newScore: number, newLives: number | null, isFinished: boolean, text: string) => {
      setDanger(false);
      setVerdict(v);
      setScore(newScore);
      setFinished(isFinished);
      const lostLife = lives !== null && newLives !== null && newLives < lives;
      setLives(newLives);
      const ev = eventForPoints(v.points, v.isValid, v.flags, v.timedOut);
      speak(lostLife && ev !== 'timeout' ? 'life_lost' : ev, { answer: text, points: v.points });
      setHistory((h) => [...h, { points: v.points, valid: v.isValid, rarity: v.rarity }]);
      setStage('verdict');
      sfx('stamp');
      window.setTimeout(() => sfx(!v.isValid ? 'bad' : v.points >= 60 ? 'great' : 'good'), 220);
      setFlash(!v.isValid ? 'bad' : v.points >= 60 ? 'great' : 'good');
      window.setTimeout(() => setFlash(null), 1300);
      if (!v.timedOut) checkAnswer(v, v.elapsedMs ?? QUESTION_MS, [...history.map((h) => h.points), v.points], text);
      // Respuestas secretas
      const t = text.toLowerCase().replace(/\s+/g, '');
      if (t.includes('237')) discoverSecret('room237') && speak('secret');
      if (t.includes('a113')) discoverSecret('a113') && speak('secret');
    },
    [history, lives, speak],
  );

  async function handleTimeout() {
    if (!run || !served) return;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const r = await api.timeout(run.runId, served.index);
        applyResult({ ...r.verdict }, r.score, r.lives, r.finished, '');
        return;
      } catch (e) {
        if (e instanceof ApiError && e.status === 409 && /queda tiempo/.test(e.message)) {
          await new Promise((res) => setTimeout(res, 700));
          continue;
        }
        // La pregunta ya no está activa (p. ej. otra pestaña): continuar
        setStage('verdict');
        return;
      }
    }
  }

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    if (stage !== 'question' || !run || !served) return;
    const text = answer.trim();
    if (!text) {
      inputRef.current?.focus();
      return;
    }
    sfx('submit');
    setDanger(false);
    setStage('judging');
    speak('thinking');
    try {
      const r = await api.answer(run.runId, served.index, text.slice(0, MAX_ANSWER_LENGTH));
      applyResult({ ...r.verdict, elapsedMs: r.elapsedMs }, r.score, r.lives, r.finished, text);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        // Duplicado o fuera de plazo: resincronizar con el servidor
        await advance(run, served.index + 1, phase);
        return;
      }
      setError(err instanceof ApiError ? err.message : 'El jurado no responde. Revisa tu conexión.');
      setStage('error');
    }
  }

  async function finish(r: RunStartResponse) {
    setStage('finishing');
    setDanger(false);
    try {
      const s = await api.summary(r.runId);
      onFinished(s, character);
    } catch {
      setError('No se pudo recuperar el resumen de la partida.');
      setStage('error');
    }
  }

  // Al llegar el veredicto desaparece la caja de respuesta: el foco pasa al botón de continuar
  // para que el teclado y los lectores de pantalla no se queden «en ninguna parte».
  const verdictActions = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (stage !== 'verdict') return;
    const id = window.setTimeout(() => {
      const btns = verdictActions.current?.querySelectorAll<HTMLButtonElement>('button');
      btns?.[btns.length - 1]?.focus({ preventScroll: true });
    }, 50);
    return () => window.clearTimeout(id);
  }, [stage]);

  async function next() {
    if (!run || !served) return;
    if (finished) {
      await finish(run);
      return;
    }
    await advance(run, served.index + 1, phase);
  }

  async function appeal() {
    if (!run || !served || appealed) return;
    try {
      await api.appeal(run.runId, served.index);
      setAppealed(true);
      unlock('appeal');
    } catch (e) {
      setAppealed(true);
      if (!(e instanceof ApiError && e.status === 409)) throw e;
    }
  }

  // Intro / Enter para avanzar
  useEffect(() => {
    if (stage !== 'verdict') return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        void next();
      }
    };
    const t = window.setTimeout(() => window.addEventListener('keydown', onKey), 400);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, finished]);

  const onSecret = (id: string) => {
    if (discoverSecret(id)) {
      sfx('static');
      speak('secret');
    }
  };

  const answerPhone = () => {
    setPhoneRinging(false);
    sfx('static');
    discoverSecret('phone');
    setLine({ character, text: '«…siete preguntas…» *clic*. Han colgado.', expression: 'asustado', event: 'secret' });
    setChorusLine(null);
  };

  const total = run?.total ?? null;
  const idx = served?.index ?? 0;
  const danger = stage === 'question' && remaining <= 7000;
  useEffect(() => {
    setThinking(stage === 'question');
    return () => setThinking(false);
  }, [stage]);
  const intensity = total === null ? Math.min(1, Math.max(0, (idx - 18) / 20)) : 0;
  const rarity = verdict ? RARITY_BY_ID[verdict.rarity] : null;

  return (
    <div className={`game ${danger ? 'is-danger' : ''} ${shadow ? 'has-shadow' : ''} vhs-${profile.settings.vhs}`}>
      <Room phase={phase.scene} set={phase.set} danger={danger} flash={flash} intensity={intensity} onSecret={onSecret} />
      <div className="shadow-pass" aria-hidden="true" />

      <header className="hud">
        <button className="hud-exit" onClick={onExit} aria-label="Salir de la partida">
          ✕ <span>Salir</span>
        </button>
        <div className="hud-center">
          <span className="rec">● REC</span>
          <span className="hud-title">{title}</span>
          <span className="hud-phase">
            {total ? `${String(idx + 1).padStart(2, '0')}/${String(total).padStart(2, '0')}` : `#${idx + 1}`} · {phase.name}
          </span>
        </div>
        <div className="hud-right">
          {lives !== null && (
            <span className="lives" aria-label={`${lives} vidas`}>
              {Array.from({ length: 3 }, (_, i) => (
                <span key={i} className={i < lives ? 'candle on' : 'candle'}>🕯️</span>
              ))}
            </span>
          )}
          <span className="hud-score" aria-label={`${score} puntos`}>
            <small>PUNTOS</small>
            {score}
          </span>
        </div>
      </header>

      {total !== null && (
        <ol className="progress" aria-label="Progreso">
          {Array.from({ length: total }, (_, i) => {
            const h = history[i];
            return (
              <li
                key={i}
                className={`${i === idx && stage !== 'verdict' ? 'current' : ''} ${h ? (h.valid ? 'done' : 'fail') : ''}`}
                style={h && h.valid ? { ['--c' as string]: RARITY_BY_ID[h.rarity as keyof typeof RARITY_BY_ID].color } : undefined}
                title={PHASES_BY_EDITION[run?.edition ?? 'terror'][i]?.name}
              />
            );
          })}
        </ol>
      )}

      <h1 className="sr-only" tabIndex={-1}>{`Partida · ${phase.name}`}</h1>
      <div className="stage">
        {stage === 'starting' && <Loading />}
        {stage === 'finishing' && <Loading text="Revelando el expediente final…" />}
        {stage === 'error' && (
          <div className="card paper">
            <ErrorBox message={error ?? 'Error'} />
            <Btn onClick={onExit}>Volver al vestíbulo</Btn>
          </div>
        )}

        {served && (stage === 'question' || stage === 'judging') && (
          <form className={`card paper question-card ${stage === 'judging' ? 'is-judging' : ''}`} onSubmit={submit}>
            <div className="card-head">
              <span className="stamp-type">{QUESTION_TYPE_LABEL[served.question.type]}</span>
              <TimerRing remainingMs={stage === 'judging' ? remaining : remaining} totalMs={QUESTION_MS} />
            </div>
            <h2 className="question-text">{served.question.text}</h2>
            <div className="fuse" aria-hidden="true">
              <span style={{ width: `${(remaining / QUESTION_MS) * 100}%` }} />
            </div>
            <label className="sr-only" htmlFor="answer">Tu respuesta</label>
            <div className="answer-row">
              <input
                id="answer"
                ref={inputRef}
                value={answer}
                onChange={(e) => setAnswer(e.target.value.slice(0, MAX_ANSWER_LENGTH))}
                placeholder="Escribe tu respuesta…"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="send"
                maxLength={MAX_ANSWER_LENGTH}
                disabled={stage !== 'question'}
              />
              <Btn type="submit" disabled={stage !== 'question' || !answer.trim()}>
                {stage === 'judging' ? 'Juzgando…' : 'Confirmar'}
              </Btn>
            </div>
            {stage === 'judging' && (
              <div className="deliberating" role="status">
                <span>EL JURADO DELIBERA</span>
                <i />
                <i />
                <i />
              </div>
            )}
          </form>
        )}

        {served && stage === 'verdict' && verdict && rarity && (
          <section className="card paper verdict-card" aria-live="assertive">
            <p className="verdict-q">{served.question.text}</p>
            <div className="verdict-answer">
              <span>Tu respuesta</span>
              <strong>{verdict.timedOut ? '— sin respuesta —' : answer || '—'}</strong>
            </div>
            <div className={`verdict-stamp ${verdict.isValid ? 'ok' : 'ko'}`} style={{ ['--c' as string]: verdict.isValid ? rarity.color : '#8e1b1b' }}>
              {verdict.isValid ? rarity.name : verdict.timedOut ? 'Tiempo agotado' : 'Rechazada'}
            </div>
            <div className="verdict-points">
              <span className="pts">+{verdict.points}</span>
              <span className="pts-label">puntos</span>
            </div>
            <p className="verdict-expl">«{verdict.explanation}»</p>
            <div className="verdict-meta">
              {verdict.isValid && verdict.totalAnswers !== undefined && verdict.totalAnswers > 1 && (
                <span>
                  {verdict.sameAnswers
                    ? `${verdict.sameAnswers} ${verdict.sameAnswers === 1 ? 'persona respondió' : 'personas respondieron'} lo mismo`
                    : 'Nadie había dado esta respuesta'}
                </span>
              )}
              <span className={`source source-${verdict.source}`}>
                {verdict.source === 'ia' ? 'Jurado IA' : verdict.source === 'cache' ? 'Jurisprudencia del jurado' : 'Juez local'}
              </span>
            </div>
            <div className="verdict-actions" ref={verdictActions}>
              {!verdict.timedOut && (verdict.points <= 15 || !verdict.isValid) && (
                <button className="link" onClick={() => void appeal()} disabled={appealed}>
                  {appealed ? 'Recurso enviado ⚖️' : 'Recurrir al jurado'}
                </button>
              )}
              <Btn onClick={() => void next()}>{finished ? 'Ver expediente final' : total === null ? 'Seguir bajando ▶' : 'Siguiente habitación ▶'}</Btn>
            </div>
          </section>
        )}
      </div>

      <Companion line={line} chorus={chorusLine} character={character} />

      {phoneRinging && (
        <button className="secret-phone" onClick={answerPhone} aria-label="Contestar al teléfono">
          ☎
        </button>
      )}
      {stage === 'transition' && <PhaseCard phase={phase} label={total === null ? `PROFUNDIDAD ${phase.index}` : undefined} />}
    </div>
  );
}
