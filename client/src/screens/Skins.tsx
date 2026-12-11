import { useState } from 'react';
import { CHARACTER_IDS, DEFAULT_SKIN, EDITION_BY_ID, skinsFor, type CharacterId, type Expression } from '@hdp/shared';
import { Character } from '../components/Character';
import { skinArt } from '../components/skins';
import { TopBar } from '../components/ui';
import { CHARACTERS } from '../lib/dialogue';
import { updateProfile, useProfile } from '../lib/profile';
import { sfx } from '../lib/audio';

type Go = (path: string) => void;

const PREVIEW: Expression[] = ['normal', 'feliz', 'asustado', 'celebrando', 'pensativo'];

/** Camerino: elegir el aspecto de cada personaje. */
export function Skins({ go }: { go: Go }) {
  const p = useProfile();
  const [char, setChar] = useState<CharacterId>(p.favorite);
  const [expr, setExpr] = useState(0);
  const equipped = p.skins?.[char] ?? DEFAULT_SKIN;
  const info = CHARACTERS[char];

  function equip(id: string) {
    updateProfile((d) => {
      d.skins = { ...(d.skins ?? {}), [char]: id };
    });
    sfx('stamp');
  }

  return (
    <div className="screen page skins-screen">
      <TopBar title="Camerino" onBack={() => go('/')} />
      <p className="muted center">Elige el aspecto de cada personaje. Se verá en tus partidas y en las salas multijugador.</p>

      <div className="skin-tabs" role="group" aria-label="Personaje">
        {CHARACTER_IDS.map((c) => (
          <button
            key={c}
            aria-pressed={c === char}
            className={c === char ? 'active' : ''}
            style={{ ['--accent' as string]: CHARACTERS[c].accent }}
            onClick={() => setChar(c)}
          >
            <span aria-hidden="true">
              <Character id={c} size={44} animate={false} />
            </span>
            <span>{CHARACTERS[c].name}</span>
          </button>
        ))}
      </div>

      <h2 className="sr-only">{`Aspectos de ${info.name}`}</h2>
      <div className="skin-grid">
        {skinsFor(char).map((s) => {
          const on = s.id === equipped;
          return (
            <article key={s.id} className={`skin-card card paper ${on ? 'equipped' : ''}`} style={{ ['--accent' as string]: skinArt(char, s.id)?.accent ?? info.accent }}>
              <button className="skin-preview" onClick={() => setExpr((e) => (e + 1) % PREVIEW.length)}>
                <span className="sr-only">Cambiar expresión: </span>
                <Character id={char} skin={s.id} expression={PREVIEW[expr]} size={150} title={`${info.name} · ${s.name}`} />
              </button>
              <h3>{s.name}</h3>
              {s.edition && (
                <span className="skin-edition small">
                  <span aria-hidden="true">{EDITION_BY_ID[s.edition].icon}</span> Colección {EDITION_BY_ID[s.edition].name}
                </span>
              )}
              <p className="small">{s.description}</p>
              <button
                className={`btn ${on ? 'btn-ghost' : 'btn-primary'}`}
                aria-disabled={on}
                onClick={() => !on && equip(s.id)}
                aria-label={on ? `${s.name}: equipado` : `Equipar ${s.name}`}
              >
                {on ? 'Equipado' : 'Equipar'}
              </button>
            </article>
          );
        })}
      </div>
      <p className="muted small center">Toca una ilustración para ver otras expresiones.</p>
    </div>
  );
}
