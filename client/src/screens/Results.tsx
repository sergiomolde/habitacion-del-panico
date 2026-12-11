import { useEffect, useMemo, useRef, useState } from 'react';
import { RARITY_BY_ID, rankFor, type CharacterId, type RunSummary } from '@hdp/shared';
import { Character } from '../components/Character';
import { Btn, RankEmblem, Speech } from '../components/ui';
import { CHARACTERS, say, type Line } from '../lib/dialogue';
import { recordRun } from '../lib/achievements';
import { getProfile, useProfile } from '../lib/profile';
import { emojiRow } from '../lib/emoji';
import { sfx } from '../lib/audio';

const MODE_TITLE: Record<string, string> = {
  daily: 'Habitación diaria',
  endless: 'Noche sin fin',
  archive: 'Archivo del terror',
  pack: 'Especialización',
};

export function Results({
  summary,
  character,
  packName,
  onHome,
  onAgain,
  onBoard,
}: {
  summary: RunSummary;
  character: CharacterId;
  packName?: string;
  onHome: () => void;
  onAgain?: () => void;
  onBoard?: () => void;
}) {
  const profile = useProfile();
  const recorded = useRef(false);
  const [prevBest] = useState(() => getProfile().stats.byMode[summary.mode]?.best ?? 0);
  const [line, setLine] = useState<Line | null>(null);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [shown, setShown] = useState(0);

  const isSeven = summary.mode !== 'endless';
  const rank = rankFor(summary.score);
  const best = useMemo(
    () => [...summary.answers].filter((a) => a.verdict.isValid).sort((a, b) => b.verdict.points - a.verdict.points)[0],
    [summary],
  );
  const newRecord = summary.score > prevBest && summary.score > 0;

  useEffect(() => {
    if (recorded.current) return;
    recorded.current = true;
    recordRun(summary, character);
    const good = isSeven ? summary.score >= 300 : summary.answers.length >= 10;
    setLine(say(character, good ? 'game_end_good' : 'game_end_bad', { points: summary.score, name: getProfile().name || 'tú' }));
    sfx(good ? 'great' : 'door');
  }, [summary, character, isSeven]);

  // Recuento animado
  useEffect(() => {
    if (profile.settings.reducedMotion) {
      setShown(summary.score);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 1400);
      setShown(Math.round(summary.score * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [summary.score, profile.settings.reducedMotion]);

  const title =
    summary.mode === 'daily'
      ? `DESAFÍO DIARIO #${summary.challengeNumber}`
      : summary.mode === 'archive'
        ? `ARCHIVO · DESAFÍO #${summary.challengeNumber}`
        : summary.mode === 'pack'
          ? `ESPECIALIZACIÓN · ${(packName ?? '').toUpperCase()}`
          : 'NOCHE SIN FIN';

  async function share() {
    try {
      const { shareResult } = await import('../lib/share');
      const r = await shareResult({
        title,
        character,
        score: summary.score,
        answers: summary.answers,
        showRank: isSeven,
        footer: isSeven ? `${summary.answers.length} habitaciones exploradas` : `${summary.answers.length} preguntas sobrevividas`,
      });
      setShareMsg(r === 'shared' ? 'Compartido.' : 'Texto copiado y tarjeta descargada. Pégalo donde quieras.');
    } catch {
      setShareMsg('No se pudo generar la tarjeta en este navegador.');
    }
  }

  return (
    <div className="screen results">
      <div className="results-head">
        <span className="vhs-small">■ STOP · {MODE_TITLE[summary.mode]}</span>
        <h1 className="results-title" tabIndex={-1}>{title}</h1>
      </div>

      <div className="results-grid">
        <section className="card paper dossier">
          <div className="dossier-tab">EXPEDIENTE {summary.runId.slice(0, 6).toUpperCase()}</div>
          <div className="dossier-top">
            <div className="dossier-photo">
              <Character id={character} expression={summary.score >= 300 || !isSeven ? 'celebrando' : 'triste'} size={150} />
              <span>{CHARACTERS[character].name}</span>
            </div>
            <div className="dossier-score">
              <small>Puntuación</small>
              <strong>{shown}</strong>
              {newRecord && <span className="badge-record">¡NUEVO RÉCORD!</span>}
              {!newRecord && prevBest > 0 && <span className="muted">Tu récord: {prevBest}</span>}
              {summary.position && summary.totalPlayers ? (
                <span className="muted">
                  Puesto {summary.position} de {summary.totalPlayers} hoy
                </span>
              ) : null}
              {!summary.ranked && summary.mode === 'archive' && <span className="muted">Rejugado: no puntúa en la clasificación histórica.</span>}
            </div>
          </div>

          {isSeven ? (
            <div className="rank-block" style={{ ['--c' as string]: rank.color }}>
              <RankEmblem rank={rank} size={92} />
              <div>
                <small>Rango</small>
                <strong>{rank.name}</strong>
                <em>{rank.tagline}</em>
              </div>
            </div>
          ) : (
            <div className="rank-block">
              <div>
                <small>Profundidad alcanzada</small>
                <strong>{summary.answers.length} preguntas</strong>
                <em>Récord personal: {Math.max(profile.stats.endlessBestDepth, summary.answers.length)}</em>
              </div>
            </div>
          )}

          <p className="emoji-row" aria-label="Resumen de rarezas">{emojiRow(summary.answers)}</p>

          <div className="results-actions">
            <Btn onClick={() => void share()}>Compartir resultado</Btn>
            {onBoard && <Btn variant="ghost" onClick={onBoard}>Clasificación</Btn>}
            {onAgain && <Btn variant="ghost" onClick={onAgain}>Jugar otra vez</Btn>}
            <Btn variant="ghost" onClick={onHome}>Volver al menú</Btn>
          </div>
          {shareMsg && <p className="muted small" role="status">{shareMsg}</p>}
        </section>

        <section className="card paper answers-list">
          <h2 className="h3">Declaraciones</h2>
          {best && (
            <div className="best-answer">
              <small>Mejor respuesta</small>
              <strong>«{best.answer}»</strong>
              <span>
                {best.verdict.points} pts · {RARITY_BY_ID[best.verdict.rarity].name}
              </span>
            </div>
          )}
          <ol>
            {summary.answers.map((a) => {
              const r = RARITY_BY_ID[a.verdict.rarity];
              return (
                <li key={a.index} className={a.verdict.isValid ? '' : 'invalid'}>
                  <p className="q">{a.question}</p>
                  <p className="a">
                    <span>{a.verdict.timedOut ? '— tiempo agotado —' : `«${a.answer}»`}</span>
                    <b style={{ color: a.verdict.isValid ? r.color : undefined }}>
                      {a.verdict.isValid ? `+${a.verdict.points}` : '0'}
                    </b>
                  </p>
                  <p className="why">
                    <em>{a.verdict.isValid ? r.name : 'Rechazada'}</em> — {a.verdict.explanation}
                  </p>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      <div className="results-companion">
        <Speech line={line} />
      </div>
    </div>
  );
}
