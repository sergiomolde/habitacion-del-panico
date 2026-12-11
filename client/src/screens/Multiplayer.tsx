import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  CHARACTER_IDS,
  EDITION_BY_ID,
  MAX_ANSWER_LENGTH,
  PHASES_BY_EDITION,
  QUESTION_TYPE_LABEL,
  RARITY_BY_ID,
  SECONDS_PER_QUESTION,
  type CharacterId,
  type MultiPlayerState,
  type MultiRoomState,
  type Phase,
  type QuestionPublic,
  type RevealRow,
  type MultiSnapshot,
  type ServerMsg,
  type Verdict,
  type PackInfo,
} from '@hdp/shared';
import { Character } from '../components/Character';
import { Room } from '../components/Room';
import { Btn, EditionPicker, ErrorBox, Loading, PhaseCard, Speech, TimerRing, TopBar, packIcon } from '../components/ui';
import { api, ApiError } from '../lib/api';
import { CHARACTERS, eventForPoints, say, type Line } from '../lib/dialogue';
import { recordMultiplayer } from '../lib/achievements';
import { getProfile, updateProfile, useProfile } from '../lib/profile';
import { setAmbience, setDanger, setSoundSet, setThinking, sfx, stopAmbience } from '../lib/audio';

type Go = (path: string) => void;
const QUESTION_MS = SECONDS_PER_QUESTION * 1000;

interface QState {
  index: number;
  question: QuestionPublic;
  deadline: number; // reloj local corregido
  phase: Phase;
}

export function Multiplayer({ go, code: initialCode }: { go: Go; code?: string }) {
  const profile = useProfile();
  const [status, setStatus] = useState<'idle' | 'connecting' | 'in' | 'closed'>('idle');
  const [room, setRoom] = useState<MultiRoomState | null>(null);
  const [you, setYou] = useState<string | null>(null);
  const [q, setQ] = useState<QState | null>(null);
  const [myVerdict, setMyVerdict] = useState<Verdict | null>(null);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [reveal, setReveal] = useState<{ index: number; rows: RevealRow[]; nextAt: number } | null>(null);
  const [standings, setStandings] = useState<MultiPlayerState[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const [now, setNow] = useState(Date.now());
  const [joinCode, setJoinCode] = useState(initialCode ?? '');
  const [packs, setPacks] = useState<Array<PackInfo & { questions: number }>>([]);
  const [packId, setPackId] = useState<string>('');
  const edition = profile.settings.edition;
  useEffect(() => setPackId(''), [edition]);
  const [line, setLine] = useState<Line | null>(null);
  const [copied, setCopied] = useState(false);
  const [transition, setTransition] = useState<Phase | null>(null);

  const codeRef = useRef<string | null>(null);
  const pollTimer = useRef<number | null>(null);
  const failures = useRef(0);
  const recorded = useRef(false);
  const leaving = useRef(false);
  const lastPhase = useRef(0);
  const myChar = useRef<CharacterId>(profile.favorite);
  /** Qué partes de la instantánea ya se han convertido en eventos (para no repetirlos en cada sondeo). */
  const seen = useRef({ joined: false, game: -1, question: -1, verdict: -1, reveal: -1, final: -1 });

  const onMsg = useCallback((m: ServerMsg) => {
    switch (m.t) {
      case 'joined':
        setYou(m.you);
        setRoom(m.room);
        setStatus('in');
        setError(null);
        codeRef.current = m.room.code;
        if (location.hash !== `#/multi/${m.room.code}`) history.replaceState(null, '', `#/multi/${m.room.code}`);
        break;
      case 'room':
        setRoom(m.room);
        if (m.room.phase === 'lobby') {
          setStandings(null);
          setReveal(null);
          setQ(null);
          recorded.current = false;
          lastPhase.current = 0;
        }
        break;
      case 'question': {
        const offset = Date.now() - m.serverNow;
        setQ({ index: m.index, question: m.question, deadline: m.deadline + offset, phase: m.phase });
        setReveal(null);
        setMyVerdict(null);
        setSubmitted(null);
        setAnswer('');
        setDanger(false);
        if (m.phase.index !== lastPhase.current) {
          lastPhase.current = m.phase.index;
          setTransition(m.phase);
          sfx('door');
          setAmbience(m.phase);
          window.setTimeout(() => setTransition(null), getProfile().settings.reducedMotion ? 500 : 1900);
        }
        break;
      }
      case 'verdict':
        setMyVerdict(m.verdict);
        sfx('stamp');
        setLine(say(myChar.current, eventForPoints(m.verdict.points, m.verdict.isValid, m.verdict.flags, m.verdict.timedOut), { points: m.verdict.points }));
        break;
      case 'reveal': {
        const offset = Date.now() - m.serverNow;
        setReveal({ index: m.index, rows: m.rows, nextAt: m.nextAt + offset });
        setDanger(false);
        sfx('whoosh');
        break;
      }
      case 'final':
        setStandings(m.standings);
        setReveal(null);
        setQ(null);
        stopAmbience();
        break;
      case 'error':
        setError(m.message);
        sfx('bad');
        break;
    }
  }, []);

  /** Traduce la instantánea del servidor a los mismos eventos que usa la interfaz. */
  const apply = useCallback(
    (snap: MultiSnapshot) => {
      const sn = seen.current;
      if (snap.game !== sn.game || snap.room.phase === 'lobby') {
        sn.game = snap.game;
        sn.question = sn.verdict = sn.reveal = sn.final = -1;
      }
      if (!sn.joined) {
        sn.joined = true;
        onMsg({ t: 'joined', you: snap.you, room: snap.room });
      } else onMsg({ t: 'room', room: snap.room });
      const qd = snap.question;
      if (qd && qd.index !== sn.question) {
        sn.question = qd.index;
        onMsg({ t: 'question', index: qd.index, question: qd.question, deadline: qd.deadline, serverNow: snap.serverNow, phase: qd.phase });
      }
      if (snap.myVerdict && snap.myVerdict.index !== sn.verdict) {
        sn.verdict = snap.myVerdict.index;
        onMsg({ t: 'verdict', index: snap.myVerdict.index, verdict: snap.myVerdict.verdict });
      }
      if (snap.reveal && snap.reveal.index !== sn.reveal) {
        sn.reveal = snap.reveal.index;
        onMsg({ t: 'reveal', index: snap.reveal.index, rows: snap.reveal.rows, nextAt: snap.reveal.nextAt, serverNow: snap.serverNow });
      }
      if (snap.final && sn.final !== snap.game) {
        sn.final = snap.game;
        onMsg({ t: 'final', standings: snap.final.standings });
      }
    },
    [onMsg],
  );

  const stopPolling = () => {
    if (pollTimer.current) window.clearTimeout(pollTimer.current);
    pollTimer.current = null;
  };

  // Sondeo ~1 s durante la partida (el temporizador corre en local con el plazo del servidor).
  const poll = useCallback(async () => {
    const code = codeRef.current;
    if (!code || leaving.current) return;
    let delay = 1000;
    try {
      const snap = await api.multi.state(code);
      if (codeRef.current !== code || leaving.current) return;
      failures.current = 0;
      setStatus('in');
      apply(snap);
      if (snap.room.phase === 'lobby' || snap.room.phase === 'final') delay = 1500;
    } catch (e) {
      if (e instanceof ApiError && (e.status === 404 || e.status === 403 || e.status === 401)) {
        codeRef.current = null;
        seen.current.joined = false;
        setRoom(null);
        setError(e.message);
        setStatus('closed');
        return;
      }
      failures.current++;
      setStatus('connecting');
      delay = Math.min(8000, 1000 * 2 ** Math.min(failures.current, 3));
    }
    stopPolling();
    pollTimer.current = window.setTimeout(() => void poll(), delay);
  }, [apply]);

  /** Ejecuta una acción; la respuesta ya trae la instantánea actualizada. */
  const act = async (fn: () => Promise<MultiSnapshot>) => {
    try {
      apply(await fn());
      return true;
    } catch (e) {
      onMsg({ t: 'error', message: e instanceof Error ? e.message : 'No se pudo conectar con el servidor.' });
      return false;
    }
  };

  const enter = async (fn: () => Promise<MultiSnapshot>) => {
    setStatus('connecting');
    seen.current = { joined: false, game: -1, question: -1, verdict: -1, reveal: -1, final: -1 };
    try {
      const snap = await fn();
      codeRef.current = snap.room.code;
      apply(snap);
      stopPolling();
      pollTimer.current = window.setTimeout(() => void poll(), 1000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo conectar con el servidor.');
      setStatus('closed');
    }
  };

  useEffect(() => {
    api.packs('global').then(setPacks).catch(() => undefined);
    const tick = window.setInterval(() => setNow(Date.now()), 150);
    return () => {
      leaving.current = true;
      window.clearInterval(tick);
      stopPolling();
      if (codeRef.current) void api.multi.leave(codeRef.current).catch(() => undefined);
      setDanger(false);
      stopAmbience();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Final: registrar en el perfil local una sola vez
  useEffect(() => {
    if (!standings || recorded.current || !you) return;
    recorded.current = true;
    const me = standings.find((s) => s.id === you);
    if (!me) return;
    const won = standings.length > 1 && standings[0]?.id === you && standings[0].score > (standings[1]?.score ?? -1);
    recordMultiplayer(me.score, won, me.character);
    setLine(say(me.character, won ? 'multi_win' : 'multi_lose', { name: me.name }));
    sfx(won ? 'great' : 'door');
  }, [standings, you]);

  // Peligro con poco tiempo
  const remaining = q ? Math.max(0, q.deadline - now) : QUESTION_MS;
  const inQuestion = room?.phase === 'question' && !!q && !reveal;

  // Revelado y recuento final sustituyen a la caja de respuesta: el foco va a su título.
  const focusKey = reveal ? `reveal-${reveal.index}` : room?.phase === 'final' ? 'final' : null;
  useEffect(() => {
    if (!focusKey) return;
    const id = window.setTimeout(() => document.querySelector<HTMLElement>('.multi-stage [data-autofocus]')?.focus({ preventScroll: true }), 80);
    return () => window.clearTimeout(id);
  }, [focusKey]);
  const danger = inQuestion && !submitted && remaining <= 7000;
  useEffect(() => setDanger(danger), [danger]);
  const thinking = inQuestion && !submitted;
  useEffect(() => {
    setThinking(thinking);
    return () => setThinking(false);
  }, [thinking]);
  // Los efectos suenan con la versión de la sala, no con la del perfil
  const roomSet = room ? PHASES_BY_EDITION[room.edition][0]!.set : null;
  useEffect(() => {
    setSoundSet(roomSet);
    return () => setSoundSet(null);
  }, [roomSet]);

  const create = (e?: FormEvent) => {
    e?.preventDefault();
    const p = getProfile();
    myChar.current = p.favorite;
    setError(null);
    void enter(() => api.multi.create(p.name || 'Anónimo', p.favorite, p.skins?.[p.favorite] ?? 'clasico', packId || null));
  };
  const join = (e?: FormEvent) => {
    e?.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (code.length < 4) return setError('Escribe el código de la habitación.');
    const p = getProfile();
    myChar.current = p.favorite;
    setError(null);
    void enter(() => api.multi.join(code, p.name || 'Anónimo', p.favorite, p.skins?.[p.favorite] ?? 'clasico'));
  };
  const leave = () => {
    leaving.current = true;
    stopPolling();
    if (codeRef.current) void api.multi.leave(codeRef.current).catch(() => undefined);
    codeRef.current = null;
    go('/');
  };
  const pick = (c: CharacterId) => {
    myChar.current = c;
    updateProfile((d) => {
      d.favorite = c;
    });
    if (codeRef.current) void act(() => api.multi.pick(codeRef.current!, c, getProfile().skins?.[c] ?? 'clasico'));
    sfx('click');
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = answer.trim();
    if (!q || !text || submitted) return;
    if (!codeRef.current) return;
    const code = codeRef.current;
    setSubmitted(text);
    // Si falla por red, se puede reintentar; si el servidor ya la tiene, se queda enviada.
    void act(() => api.multi.answer(code, q.index, text.slice(0, MAX_ANSWER_LENGTH))).then((ok) => {
      if (!ok) setSubmitted(null);
    });
    sfx('submit');
    setLine(say(myChar.current, 'thinking'));
  };
  const copyInvite = async () => {
    if (!room) return;
    const url = `${location.origin}/#/multi/${room.code}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Habitación del pánico', text: `Entra en mi habitación: ${room.code}`, url });
      else await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      } catch {
        /* sin portapapeles */
      }
    }
  };

  // ── Vistas ──
  if (status === 'idle' || (status === 'closed' && !room)) {
    return (
      <div className="screen page">
        <TopBar title="Multijugador" onBack={() => go('/')} />
        <p className="page-intro">
          Habitaciones privadas en tiempo real: mismas preguntas, mismo reloj, cada cual con su puntuación. De 2 a 8 personas.
        </p>
        {error && <ErrorBox message={error} />}
        <div className="multi-menu">
          <form className="card paper" onSubmit={create}>
            <h2 className="h3">Crear habitación</h2>
            <EditionPicker />
            <label className="field">
              <span>Temática</span>
              <select value={packId} onChange={(e) => setPackId(e.target.value)}>
                <option value="">Mezcla equilibrada</option>
                {packs.filter((p) => p.questions >= 7 && (edition === 'global' || p.edition === edition)).map((p) => (
                  <option key={p.id} value={p.id}>
                    {packIcon(p.icon)} {p.name}
                  </option>
                ))}
              </select>
            </label>
            <Btn type="submit">Crear y obtener código</Btn>
          </form>
          <form className="card paper" onSubmit={join}>
            <h2 className="h3">Unirse con código</h2>
            <label className="field">
              <span>Código de 5 caracteres</span>
              <input
                className="code-input"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5))}
                placeholder="ABCDE"
                autoCapitalize="characters"
                autoComplete="off"
              />
            </label>
            <Btn type="submit" variant="paper">Entrar</Btn>
          </form>
        </div>
      </div>
    );
  }

  if (!room || !you) {
    return (
      <div className="screen page">
        <TopBar title="Multijugador" onBack={leave} />
        {error ? <ErrorBox message={error} onRetry={() => { setError(null); setStatus('idle'); }} /> : <Loading text="Buscando la habitación…" />}
      </div>
    );
  }

  const me = room.players.find((p) => p.id === you);
  const isHost = !!me?.isHost;
  const sorted = [...room.players].sort((a, b) => b.score - a.score);
  const phase = q?.phase ?? PHASES_BY_EDITION[room.edition][0]!;

  return (
    <div className={`game multi ${danger ? 'is-danger' : ''} vhs-${profile.settings.vhs}`}>
      <Room phase={room.phase === 'lobby' ? 1 : phase.scene} set={room.phase === 'lobby' ? PHASES_BY_EDITION[room.edition][0]!.set : phase.set} danger={danger} dim={room.phase === 'lobby' || room.phase === 'final'} />
      <header className="hud">
        <button className="hud-exit" onClick={leave} aria-label="Salir de la habitación">✕ <span>Salir</span></button>
        <div className="hud-center">
          <span className="rec">● {status === 'connecting' ? 'RECONECTANDO' : 'EN VIVO'}</span>
          <span className="hud-title">Habitación {room.code}</span>
          {room.phase !== 'lobby' && room.phase !== 'final' && (
            <span className="hud-phase">
              {String(room.questionIndex + 1).padStart(2, '0')}/{String(room.total).padStart(2, '0')} · {phase.name}
            </span>
          )}
        </div>
        <div className="hud-right">
          <span className="hud-score"><small>PUNTOS</small>{me?.score ?? 0}</span>
        </div>
      </header>

      <div className="stage multi-stage">
        {error && (
          <div className="toast-error" role="alert">
            {error}{' '}
            <button className="toast-close" onClick={() => setError(null)} aria-label="Cerrar aviso">✕</button>
          </div>
        )}

        {room.phase === 'lobby' && (
          <section className="card paper lobby">
            <h2 className="h3">Sala de espera</h2>
            <div className="code-big" aria-label={`Código ${room.code.split('').join(' ')}`}>{room.code}</div>
            <div className="row center">
              <Btn variant="paper" onClick={() => void copyInvite()}>{copied ? 'Enlace copiado' : 'Invitar (copiar enlace)'}</Btn>
            </div>
            <p className="muted small">
              {EDITION_BY_ID[room.edition].icon} {EDITION_BY_ID[room.edition].name} ·{' '}
              {room.packId ? `Temática: ${packs.find((p) => p.id === room.packId)?.name ?? room.packId}` : 'Temática: mezcla equilibrada'} · {room.players.length}/8
            </p>
            <ul className="lobby-players">
              {room.players.map((p) => (
                <li key={p.id} className={p.connected ? '' : 'away'}>
                  <Character id={p.character} skin={p.skin} size={70} expression={p.id === you ? 'feliz' : 'normal'} />
                  <strong>{p.name}{p.id === you ? ' (tú)' : ''}</strong>
                  <small>{p.isHost ? 'anfitrión' : p.connected ? 'listo' : 'desconectado'}</small>
                </li>
              ))}
            </ul>
            <span className="field-label">Tu personaje</span>
            <div className="pick-row small">
              {CHARACTER_IDS.map((c) => (
                <button key={c} className={`pick-char ${me?.character === c ? 'on' : ''}`} style={{ ['--accent' as string]: CHARACTERS[c].accent }} onClick={() => pick(c)} aria-pressed={me?.character === c}>
                  <Character id={c} size={52} animate={false} />
                  <strong>{CHARACTERS[c].name}</strong>
                </button>
              ))}
            </div>
            {isHost ? (
              <Btn onClick={() => codeRef.current && void act(() => api.multi.start(codeRef.current!))} disabled={room.players.filter((p) => p.connected).length < 2}>
                {room.players.filter((p) => p.connected).length < 2 ? 'Esperando a alguien más…' : 'Cerrar la puerta y empezar'}
              </Btn>
            ) : (
              <p className="muted">Esperando a que el anfitrión cierre la puerta…</p>
            )}
          </section>
        )}

        {inQuestion && q && (
          <form className="card paper question-card" onSubmit={submit}>
            <div className="card-head">
              <span className="stamp-type">{QUESTION_TYPE_LABEL[q.question.type]}</span>
              <TimerRing remainingMs={remaining} totalMs={QUESTION_MS} />
            </div>
            <h2 className="question-text">{q.question.text}</h2>
            <div className="fuse" aria-hidden="true"><span style={{ width: `${(remaining / QUESTION_MS) * 100}%` }} /></div>
            {!submitted ? (
              <div className="answer-row">
                <label className="sr-only" htmlFor="manswer">Tu respuesta</label>
                <input id="manswer" value={answer} onChange={(e) => setAnswer(e.target.value.slice(0, MAX_ANSWER_LENGTH))} placeholder="Escribe tu respuesta…" autoComplete="off" autoFocus maxLength={MAX_ANSWER_LENGTH} enterKeyHint="send" disabled={remaining <= 0} />
                <Btn type="submit" disabled={!answer.trim() || remaining <= 0}>Confirmar</Btn>
              </div>
            ) : (
              <div className="submitted">
                <span>Tu respuesta: <strong>«{submitted}»</strong></span>
                {myVerdict ? (
                  <span className="mini-verdict" style={{ color: myVerdict.isValid ? RARITY_BY_ID[myVerdict.rarity].color : undefined }}>
                    {myVerdict.isValid ? `${RARITY_BY_ID[myVerdict.rarity].name} · +${myVerdict.points}` : 'Rechazada · 0'}
                  </span>
                ) : (
                  <span className="deliberating"><span>EL JURADO DELIBERA</span><i /><i /><i /></span>
                )}
              </div>
            )}
            <ul className="answered-dots" aria-label="Quién ha respondido">
              {room.players.map((p) => (
                <li key={p.id} className={p.answered ? 'on' : ''} title={p.name}>
                  <Character id={p.character} skin={p.skin} size={30} animate={false} expression={p.answered ? 'feliz' : 'pensativo'} />
                </li>
              ))}
            </ul>
          </form>
        )}

        {room.phase === 'reveal' && !reveal && <Loading text="El jurado termina de deliberar…" />}

        {reveal && (
          <section className="card paper reveal">
            <h2 className="h3" tabIndex={-1} data-autofocus>Declaraciones · pregunta {reveal.index + 1}</h2>
            <p className="verdict-q">{q?.question.text}</p>
            <ul className="reveal-rows">
              {[...reveal.rows].sort((a, b) => b.verdict.points - a.verdict.points).map((r) => {
                const rar = RARITY_BY_ID[r.verdict.rarity];
                return (
                  <li key={r.playerId} className={r.playerId === you ? 'you' : ''}>
                    <Character id={r.character} skin={r.skin} size={44} animate={false} expression={!r.verdict.isValid ? 'triste' : r.verdict.points >= 60 ? 'celebrando' : 'feliz'} />
                    <div>
                      <strong>{r.name}</strong>
                      <span>{r.verdict.timedOut ? '— sin respuesta —' : `«${r.answer}»`}</span>
                      <em>{r.verdict.explanation}</em>
                    </div>
                    <b style={{ color: r.verdict.isValid ? rar.color : undefined }}>
                      {r.verdict.isValid ? `+${r.verdict.points}` : '0'}
                      <small>{r.verdict.isValid ? rar.name : 'Rechazada'}</small>
                    </b>
                  </li>
                );
              })}
            </ul>
            <p className="muted small">
              {room.questionIndex + 1 >= room.total ? 'Recuento final' : 'Siguiente pregunta'} en {Math.max(0, Math.ceil((reveal.nextAt - now) / 1000))} s
            </p>
          </section>
        )}

        {room.phase === 'final' && standings && (
          <section className="card paper final">
            <h2 className="h3" tabIndex={-1} data-autofocus>Recuento final</h2>
            <div className="podium">
              {[standings[1], standings[0], standings[2]].map((p, i) =>
                p ? (
                  <div key={p.id} className={`podium-step step-${i === 1 ? 1 : i === 0 ? 2 : 3}`}>
                    <Character id={p.character} skin={p.skin} size={i === 1 ? 120 : 90} expression={i === 1 ? 'celebrando' : 'feliz'} />
                    <strong>{p.name}</strong>
                    <b>{p.score}</b>
                    <span className="step">{i === 1 ? 1 : i === 0 ? 2 : 3}</span>
                  </div>
                ) : (
                  <div key={i} className="podium-step empty" />
                ),
              )}
            </div>
            <ol className="board" start={1}>
              {standings.map((p, i) => (
                <li key={p.id} className={p.id === you ? 'you' : ''}>
                  <span className="pos">{i + 1}</span>
                  <Character id={p.character} skin={p.skin} size={34} animate={false} />
                  <span className="who">{p.name}</span>
                  <b>{p.score}</b>
                </li>
              ))}
            </ol>
            <div className="row center">
              {isHost && <Btn onClick={() => codeRef.current && void act(() => api.multi.again(codeRef.current!))}>Otra partida en esta habitación</Btn>}
              <Btn variant="ghost" onClick={leave}>Salir</Btn>
            </div>
            {!isHost && <p className="muted small">El anfitrión puede abrir otra partida aquí mismo.</p>}
          </section>
        )}

        {(room.phase === 'question' || room.phase === 'reveal') && (
          <aside className="mini-board" aria-label="Marcador">
            {sorted.map((p) => (
              <span key={p.id} className={p.id === you ? 'you' : ''}>
                {p.name} <b>{p.score}</b>
              </span>
            ))}
          </aside>
        )}
      </div>

      <div className="companion">
        <Speech line={line} />
        <Character id={me?.character ?? myChar.current} skin={me?.skin} expression={line?.expression ?? 'normal'} size={150} />
      </div>
      {transition && <PhaseCard phase={transition} />}
    </div>
  );
}
