import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { EDITIONS, EDITION_BY_ID, QUESTION_TYPE_LABEL, RARITY_TIERS, type EditionId, type QuestionType, type RarityId } from '@hdp/shared';
import { Btn, ErrorBox, Loading, TabPanel, Tabs, TopBar } from '../components/ui';
import { adminApi, ApiError } from '../lib/api';

type Go = (path: string) => void;
type Tab = 'resumen' | 'preguntas' | 'packs' | 'programacion' | 'evaluaciones' | 'recursos' | 'jugadores';

const TABS: Array<[Tab, string]> = [
  ['resumen', 'Resumen'],
  ['preguntas', 'Preguntas'],
  ['packs', 'Packs'],
  ['programacion', 'Programación'],
  ['evaluaciones', 'Evaluaciones IA'],
  ['recursos', 'Recursos'],
  ['jugadores', 'Jugadores'],
];

function useAdmin<T>(path: string, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    setError(null);
    adminApi
      .call<T>(path)
      .then((d) => alive && setData(d))
      .catch((e: ApiError) => alive && setError(e.message));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, n, ...deps]);
  return { data, error, reload: () => setN((x) => x + 1), setData };
}

export function Admin({ go }: { go: Go }) {
  const [logged, setLogged] = useState(adminApi.loggedIn);
  const [tab, setTab] = useState<Tab>('resumen');
  const [pw, setPw] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function login(e: FormEvent) {
    e.preventDefault();
    try {
      await adminApi.login(pw);
      setPw('');
      setLogged(true);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error');
    }
  }

  if (!logged) {
    return (
      <div className="screen page">
        <TopBar title="Panel privado" onBack={() => go('/')} />
        <form className="card paper narrow" onSubmit={login}>
          <h3>Acceso restringido</h3>
          <label className="field">
            <span>Contraseña de administración</span>
            <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" autoFocus />
          </label>
          {error && <ErrorBox message={error} />}
          <Btn type="submit">Entrar</Btn>
          <p className="muted small">La contraseña se define en el servidor con la variable ADMIN_PASSWORD.</p>
        </form>
      </div>
    );
  }

  return (
    <div className="screen page admin">
      <TopBar
        title="Panel privado"
        onBack={() => go('/')}
        right={
          <button
            className="link"
            onClick={() => {
              adminApi.logout();
              setLogged(false);
            }}
          >
            Cerrar sesión
          </button>
        }
      />
      <Tabs id="admin" label="Secciones del panel" className="admin-tabs" tabs={TABS} value={tab} onChange={setTab} />
      <TabPanel id="admin" value={tab} className="admin-body">
        {tab === 'resumen' && <Summary />}
        {tab === 'preguntas' && <Questions />}
        {tab === 'packs' && <PacksAdmin />}
        {tab === 'programacion' && <Schedule />}
        {tab === 'evaluaciones' && <Evaluations />}
        {tab === 'recursos' && <Appeals />}
        {tab === 'jugadores' && <Players />}
      </TabPanel>
    </div>
  );
}

// ── Resumen ──────────────────────────────────────────────────
interface StatsResp {
  today: string;
  aiEnabled: boolean;
  judgeModel: string;
  dailyCallLimit: number;
  players: number;
  activeToday: number;
  runsByMode: Array<{ mode: string; n: number; finished: number }>;
  questions: { n: number; a: number };
  cachedEvaluations: number;
  pendingAppeals: number;
  judge: {
    today: Record<string, number>;
    cacheHitRate: number;
    aiCallsToday: number;
    costTodayUsd: number;
    costTotalUsd: number;
    usageToday: Array<{ model: string; i: number; o: number; cr: number; cw: number; n: number; ok: number }>;
    latencyMs: { p50: number | null; p95: number | null; max: number | null };
  };
  multiplayer: { rooms: number; players: number };
  days: Array<{ date: string; runs: number; players: number; avg: number }>;
}

function Summary() {
  const { data, error, reload } = useAdmin<StatsResp>('/stats');
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  const j = data.judge;
  const max = Math.max(1, ...data.days.map((d) => d.runs));
  return (
    <div className="admin-grid">
      <section className="card paper">
        <h3>Juego</h3>
        <div className="kpis">
          <div><b>{data.players}</b><span>Jugadores</span></div>
          <div><b>{data.activeToday}</b><span>Activos 24 h</span></div>
          <div><b>{data.questions.a}/{data.questions.n}</b><span>Preguntas activas</span></div>
          <div><b>{data.pendingAppeals}</b><span>Recursos pendientes</span></div>
          <div><b>{data.multiplayer.rooms}</b><span>Salas abiertas</span></div>
          <div><b>{data.multiplayer.players}</b><span>En salas</span></div>
        </div>
        <table className="table">
          <thead><tr><th>Modo</th><th>Partidas</th><th>Terminadas</th></tr></thead>
          <tbody>
            {data.runsByMode.map((r) => (
              <tr key={r.mode}><td>{r.mode}</td><td>{r.n}</td><td>{r.finished}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="card paper">
        <h3>Jurado ({data.aiEnabled ? `IA: ${data.judgeModel}` : 'IA desactivada · juez local'})</h3>
        <div className="kpis">
          <div><b>{j.today.judged ?? 0}</b><span>Evaluaciones hoy</span></div>
          <div><b>{Math.round(j.cacheHitRate * 100)}%</b><span>Acierto de caché</span></div>
          <div><b>{j.aiCallsToday}/{data.dailyCallLimit}</b><span>Llamadas IA hoy</span></div>
          <div><b>${j.costTodayUsd.toFixed(4)}</b><span>Coste estimado hoy</span></div>
          <div><b>${j.costTotalUsd.toFixed(4)}</b><span>Coste estimado total</span></div>
          <div><b>{j.latencyMs.p50 ?? '—'} / {j.latencyMs.p95 ?? '—'}</b><span>Latencia p50/p95 (ms)</span></div>
          <div><b>{j.today.prechecked ?? 0}</b><span>Filtradas sin IA</span></div>
          <div><b>{j.today.aiErrors ?? 0}</b><span>Errores IA</span></div>
          <div><b>{j.today.localJudged ?? 0}</b><span>Juez local</span></div>
          <div><b>{data.cachedEvaluations}</b><span>Veredictos en caché</span></div>
        </div>
        {j.usageToday.length > 0 && (
          <table className="table">
            <thead><tr><th>Modelo</th><th>Llamadas</th><th>Entrada</th><th>Salida</th><th>Caché leída</th></tr></thead>
            <tbody>
              {j.usageToday.map((u) => (
                <tr key={u.model}><td>{u.model}</td><td>{u.n}</td><td>{u.i}</td><td>{u.o}</td><td>{u.cr}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <section className="card paper wide">
        <h3>Desafío diario · últimos 14 días</h3>
        <div className="bars" role="img" aria-label="Partidas diarias por día">
          {data.days.map((d) => (
            <div key={d.date} className="bar" title={`${d.date}: ${d.runs} partidas, media ${d.avg}`}>
              <i style={{ height: `${(d.runs / max) * 100}%` }} />
              <small>{d.date.slice(8)}</small>
              <b>{d.runs || ''}</b>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// ── Preguntas ────────────────────────────────────────────────
interface QRow {
  id: string;
  text: string;
  type: QuestionType;
  pack: string;
  difficulty: 1 | 2 | 3;
  notes: string;
  obvious: string[];
  accepted: string[];
  active: boolean;
  timesAnswered: number;
}
interface PackRow {
  id: string;
  name: string;
  description: string;
  icon: string;
  edition: EditionId;
  active: number;
  sort: number;
  questions: number;
}

const EMPTY_Q: Omit<QRow, 'timesAnswered'> = { id: '', text: '', type: 'creativa', pack: 'general', difficulty: 1, notes: '', obvious: [], accepted: [], active: true };

function Questions() {
  const { data, error, reload } = useAdmin<QRow[]>('/questions');
  const packs = useAdmin<PackRow[]>('/packs');
  const [filter, setFilter] = useState('');
  const [pack, setPack] = useState('');
  const [editing, setEditing] = useState<Omit<QRow, 'timesAnswered'> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const list = useMemo(
    () => (data ?? []).filter((q) => (!pack || q.pack === pack) && (!filter || q.text.toLowerCase().includes(filter.toLowerCase()) || q.id.includes(filter))),
    [data, filter, pack],
  );

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const body = { ...editing, id: isNew ? editing.id || undefined : undefined };
    try {
      if (isNew) await adminApi.call('/questions', 'POST', body);
      else await adminApi.call(`/questions/${editing.id}`, 'PUT', body);
      setMsg(isNew ? 'Pregunta creada.' : 'Pregunta guardada (la caché de evaluaciones de esta pregunta se ha reiniciado).');
      setEditing(null);
      reload();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : 'Error');
    }
  }

  async function remove(id: string) {
    if (!confirm('¿Eliminar esta pregunta? Si ya se ha jugado, solo se desactivará.')) return;
    try {
      const r = await adminApi.call<{ deactivated?: boolean }>(`/questions/${id}`, 'DELETE');
      setMsg(r.deactivated ? 'La pregunta ya se había jugado: se ha desactivado para conservar el archivo.' : 'Eliminada.');
      setEditing(null);
      reload();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : 'Error');
    }
  }

  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;

  return (
    <div>
      <div className="row admin-toolbar">
        <input placeholder="Buscar…" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <select value={pack} onChange={(e) => setPack(e.target.value)}>
          <option value="">Todos los packs</option>
          {packs.data?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <Btn onClick={() => { setEditing({ ...EMPTY_Q }); setIsNew(true); }}>Nueva pregunta</Btn>
      </div>
      {msg && <p className="notice small" role="status">{msg}</p>}

      {editing && (
        <form className="card paper editor" onSubmit={save}>
          <h3>{isNew ? 'Nueva pregunta' : `Editar ${editing.id}`}</h3>
          {isNew && (
            <label className="field"><span>Id (opcional, a-z0-9_-)</span><input value={editing.id} onChange={(e) => setEditing({ ...editing, id: e.target.value })} /></label>
          )}
          <label className="field"><span>Enunciado</span><textarea value={editing.text} onChange={(e) => setEditing({ ...editing, text: e.target.value })} rows={2} required minLength={5} maxLength={200} /></label>
          <div className="row">
            <label className="field"><span>Tipo</span>
              <select value={editing.type} onChange={(e) => setEditing({ ...editing, type: e.target.value as QuestionType })}>
                {(Object.keys(QUESTION_TYPE_LABEL) as QuestionType[]).map((t) => <option key={t} value={t}>{QUESTION_TYPE_LABEL[t]}</option>)}
              </select>
            </label>
            <label className="field"><span>Pack</span>
              <select value={editing.pack} onChange={(e) => setEditing({ ...editing, pack: e.target.value })}>
                {packs.data?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            <label className="field"><span>Dificultad</span>
              <select value={editing.difficulty} onChange={(e) => setEditing({ ...editing, difficulty: Number(e.target.value) as 1 | 2 | 3 })}>
                <option value={1}>1 · suave</option><option value={2}>2 · media</option><option value={3}>3 · dura</option>
              </select>
            </label>
            <label className="toggle"><input type="checkbox" checked={editing.active} onChange={(e) => setEditing({ ...editing, active: e.target.checked })} /><span className="toggle-ui" /><span>Activa</span></label>
          </div>
          <label className="field"><span>Notas para el jurado IA</span><textarea value={editing.notes} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} rows={2} maxLength={600} /></label>
          <label className="field"><span>Respuestas obvias (una por línea) → puntúan como «Víctima fácil»</span>
            <textarea value={editing.obvious.join('\n')} onChange={(e) => setEditing({ ...editing, obvious: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) })} rows={3} />
          </label>
          {editing.type === 'objetiva' && (
            <label className="field"><span>Respuestas aceptadas (objetivas): «canónica|alias#frecuencia(1-4)», una por línea</span>
              <textarea value={editing.accepted.join('\n')} onChange={(e) => setEditing({ ...editing, accepted: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) })} rows={5} />
            </label>
          )}
          <div className="row">
            <Btn type="submit">Guardar</Btn>
            <Btn variant="ghost" onClick={() => setEditing(null)}>Cancelar</Btn>
            {!isNew && <Btn variant="danger" onClick={() => void remove(editing.id)}>Eliminar</Btn>}
          </div>
        </form>
      )}

      <table className="table">
        <thead><tr><th>Id</th><th>Pregunta</th><th>Tipo</th><th>Pack</th><th>Dif.</th><th>Usos</th><th /></tr></thead>
        <tbody>
          {list.map((q) => (
            <tr key={q.id} className={q.active ? '' : 'inactive'}>
              <td>{q.id}</td>
              <td>{q.text}</td>
              <td>{QUESTION_TYPE_LABEL[q.type]}</td>
              <td>{q.pack}</td>
              <td>{q.difficulty}</td>
              <td>{q.timesAnswered}</td>
              <td><button className="link" onClick={() => { setEditing({ ...q }); setIsNew(false); window.scrollTo({ top: 0 }); }}>Editar</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">{list.length} preguntas</p>
    </div>
  );
}

// ── Packs ────────────────────────────────────────────────────
function PacksAdmin() {
  const { data, error, reload } = useAdmin<PackRow[]>('/packs');
  const [edit, setEdit] = useState<PackRow | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!edit) return;
    try {
      await adminApi.call(`/packs/${edit.id}`, 'PUT', { name: edit.name, description: edit.description, icon: edit.icon, edition: edit.edition, active: !!edit.active, sort: Number(edit.sort) || 0 });
      setEdit(null);
      setMsg('Pack guardado.');
      reload();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : 'Error');
    }
  }
  async function remove(id: string) {
    if (!confirm('¿Eliminar el pack?')) return;
    try {
      await adminApi.call(`/packs/${id}`, 'DELETE');
      setMsg('Eliminado.');
      reload();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : 'Error');
    }
  }
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  return (
    <div>
      <div className="row admin-toolbar">
        <Btn onClick={() => setEdit({ id: '', name: '', description: '', icon: 'film', edition: 'terror', active: 1, sort: data.length, questions: 0 })}>Nuevo pack</Btn>
      </div>
      {msg && <p className="notice small">{msg}</p>}
      {edit && (
        <form className="card paper editor" onSubmit={save}>
          <div className="row">
            <label className="field"><span>Id</span><input value={edit.id} onChange={(e) => setEdit({ ...edit, id: e.target.value })} pattern="[a-z0-9-]{2,24}" required /></label>
            <label className="field"><span>Nombre</span><input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} required /></label>
            <label className="field"><span>Icono</span>
              <select value={edit.icon} onChange={(e) => setEdit({ ...edit, icon: e.target.value })}>
                {['film', 'vhs', 'gamepad', 'tv', 'dice', 'book', 'mask', 'claw', 'spiral', 'axe', 'door', 'globe', 'scroll', 'flask', 'ball', 'music', 'clapper', 'pan', 'house', 'castle', 'toy', 'dragon', 'banana', 'web', 'crown', 'palette'].map((i) => <option key={i}>{i}</option>)}
              </select>
            </label>
            <label className="field"><span>Versión</span>
              <select value={edit.edition} onChange={(e) => setEdit({ ...edit, edition: e.target.value as EditionId })}>
                {EDITIONS.filter((e) => e.id !== 'global').map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </label>
            <label className="field"><span>Orden</span><input type="number" value={edit.sort} onChange={(e) => setEdit({ ...edit, sort: Number(e.target.value) })} /></label>
          </div>
          <label className="field"><span>Descripción</span><input value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} maxLength={140} /></label>
          <label className="toggle"><input type="checkbox" checked={!!edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked ? 1 : 0 })} /><span className="toggle-ui" /><span>Activo</span></label>
          <div className="row"><Btn type="submit">Guardar</Btn><Btn variant="ghost" onClick={() => setEdit(null)}>Cancelar</Btn></div>
        </form>
      )}
      <table className="table">
        <thead><tr><th>Id</th><th>Nombre</th><th>Versión</th><th>Preguntas</th><th>Activo</th><th /></tr></thead>
        <tbody>
          {data.map((p) => (
            <tr key={p.id} className={p.active ? '' : 'inactive'}>
              <td>{p.id}</td><td>{p.name}<br /><small className="muted">{p.description}</small></td><td>{EDITION_BY_ID[p.edition]?.name ?? p.edition}</td><td>{p.questions}</td><td>{p.active ? 'sí' : 'no'}</td>
              <td>
                <button className="link" onClick={() => setEdit(p)}>Editar</button>{' '}
                <button className="link" onClick={() => void remove(p.id)} disabled={p.questions > 0}>Eliminar</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Programación ─────────────────────────────────────────────
interface SchedRow { date: string; questionIds: string[] | null; createdBy: string | null; played: number }

function Schedule() {
  const [edition, setEdition] = useState<EditionId>('terror');
  const { data, error, reload } = useAdmin<SchedRow[]>(`/schedule?edition=${edition}`);
  const qs = useAdmin<QRow[]>('/questions');
  const [edit, setEdit] = useState<{ date: string; ids: string[] } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const byId = useMemo(() => new Map((qs.data ?? []).map((q) => [q.id, q])), [qs.data]);

  async function generate(date: string) {
    try {
      const r = await adminApi.call<{ questionIds: string[] }>(`/schedule/${date}/generate?edition=${edition}`, 'POST');
      setMsg(`Generado automáticamente: ${r.questionIds.join(', ')}`);
      reload();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : 'Error');
    }
  }
  async function save() {
    if (!edit) return;
    try {
      await adminApi.call(`/schedule/${edit.date}?edition=${edition}`, 'PUT', { questionIds: edit.ids });
      setMsg('Desafío programado.');
      setEdit(null);
      reload();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : 'Error');
    }
  }
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  return (
    <div>
      <p className="muted small">
        Si un día no está programado, el servidor genera la selección al primer acceso (determinista y equilibrada). Un
        desafío con partidas ya no se puede cambiar. Cada versión tiene su propio desafío.
      </p>
      <label className="field">
        <span>Versión</span>
        <select value={edition} onChange={(e) => { setEdition(e.target.value as EditionId); setEdit(null); }}>
          {EDITIONS.map((e) => <option key={e.id} value={e.id}>{e.icon} {e.name}</option>)}
        </select>
      </label>
      {msg && <p className="notice small">{msg}</p>}
      {edit && (
        <div className="card paper editor">
          <h3>Programar {edit.date}</h3>
          {edit.ids.map((id, i) => (
            <label key={i} className="field">
              <span>Pregunta {i + 1}</span>
              <select value={id} onChange={(e) => setEdit({ ...edit, ids: edit.ids.map((x, j) => (j === i ? e.target.value : x)) })}>
                <option value="">— elegir —</option>
                {qs.data?.filter((q) => q.active).map((q) => <option key={q.id} value={q.id}>{q.id} · {q.text.slice(0, 80)}</option>)}
              </select>
            </label>
          ))}
          <div className="row">
            <Btn onClick={() => void save()} disabled={edit.ids.some((x) => !x) || new Set(edit.ids).size !== 7}>Guardar</Btn>
            <Btn variant="ghost" onClick={() => setEdit(null)}>Cancelar</Btn>
          </div>
        </div>
      )}
      <table className="table">
        <thead><tr><th>Fecha</th><th>Preguntas</th><th>Origen</th><th>Partidas</th><th /></tr></thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.date}>
              <td>{d.date}</td>
              <td className="small">{d.questionIds ? d.questionIds.map((id) => byId.get(id)?.text.slice(0, 40) ?? id).join(' · ') : <em className="muted">sin programar (automático)</em>}</td>
              <td>{d.createdBy ?? '—'}</td>
              <td>{d.played}</td>
              <td>
                {d.played === 0 && (
                  <>
                    <button className="link" onClick={() => setEdit({ date: d.date, ids: d.questionIds ?? Array(7).fill('') })}>Editar</button>{' '}
                    <button className="link" onClick={() => void generate(d.date)}>Regenerar</button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Evaluaciones ─────────────────────────────────────────────
interface EvalRow {
  id: number;
  question_id: string;
  question: string;
  sample_answer: string;
  result: { isValid: boolean; invalidReason: string; rarity: RarityId; explanation: string; canonical: string; questionType: string; originality: number };
  source: string;
  model: string | null;
  override: number;
  flagged: number;
  hits: number;
}

function Evaluations() {
  const [filter, setFilter] = useState('flagged');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const { data, error, reload } = useAdmin<EvalRow[]>(`/evaluations?filter=${filter}&q=${encodeURIComponent(search)}`);
  async function patch(id: number, body: Record<string, unknown>) {
    await adminApi.call(`/evaluations/${id}`, 'PATCH', body);
    reload();
  }
  async function del(id: number) {
    await adminApi.call(`/evaluations/${id}`, 'DELETE');
    reload();
  }
  return (
    <div>
      <form className="row admin-toolbar" onSubmit={(e) => { e.preventDefault(); setSearch(q); }}>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="flagged">Marcadas para revisar</option>
          <option value="invalid">Rechazadas</option>
          <option value="top">Rarezas máximas</option>
          <option value="override">Corregidas a mano</option>
          <option value="all">Todas</option>
        </select>
        <input placeholder="Buscar respuesta o pregunta…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Btn type="submit" variant="paper">Buscar</Btn>
      </form>
      <p className="muted small">
        Corregir un veredicto lo fija para siempre (no volverá a consultarse a la IA para esa respuesta). «Borrar» elimina la
        caché: la próxima vez la IA volverá a evaluarla.
      </p>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && !data.length && <p className="empty">Nada que revisar aquí.</p>}
      <ul className="evals">
        {data?.map((e) => (
          <li key={e.id} className="card paper">
            <p className="muted small">{e.question}</p>
            <p><strong>«{e.sample_answer}»</strong> → <em>{e.result.canonical}</em></p>
            <p className="small">
              {e.result.isValid ? `Válida · ${e.result.rarity}` : `Inválida (${e.result.invalidReason})`} · {e.result.questionType} · origen {e.source}
              {e.model ? ` (${e.model})` : ''} · usada {e.hits} veces {e.override ? '· CORREGIDA' : ''}
            </p>
            <p className="small">«{e.result.explanation}»</p>
            <div className="row wrap">
              <select value={e.result.isValid ? e.result.rarity : 'invalid'} onChange={(ev) => void patch(e.id, ev.target.value === 'invalid' ? { isValid: false } : { isValid: true, rarity: ev.target.value })}>
                <option value="invalid">Inválida</option>
                {RARITY_TIERS.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.points})</option>)}
              </select>
              <button className="link" onClick={() => void patch(e.id, { reviewedOnly: true })}>Marcar revisada</button>
              <button className="link" onClick={() => { const t = prompt('Nueva explicación', e.result.explanation); if (t) void patch(e.id, { explanation: t }); }}>Editar explicación</button>
              <button className="link danger" onClick={() => void del(e.id)}>Borrar de caché</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Recursos ─────────────────────────────────────────────────
interface AppealRow { id: number; evaluation_id: number | null; player_name: string; question: string; answer: string; comment: string; status: string; created_at: number }

function Appeals() {
  const [status, setStatus] = useState('pendiente');
  const { data, error, reload } = useAdmin<AppealRow[]>(`/appeals?status=${status}`);
  const [pick, setPick] = useState<Record<number, RarityId>>({});
  async function resolve(a: AppealRow, s: 'aceptado' | 'rechazado') {
    await adminApi.call(`/appeals/${a.id}`, 'PATCH', s === 'aceptado' ? { status: s, rarity: pick[a.id] ?? 'superviviente' } : { status: s });
    reload();
  }
  return (
    <div>
      <div className="row admin-toolbar">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="pendiente">Pendientes</option>
          <option value="aceptado">Aceptados</option>
          <option value="rechazado">Rechazados</option>
        </select>
      </div>
      <p className="muted small">
        Al aceptar un recurso eliges su categoría: el jugador recibe la diferencia de puntos en esa partida y la corrección
        queda en «Evaluaciones IA» (filtro «Corregidas a mano») para quien responda lo mismo después.
      </p>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && !data.length && <p className="empty">Sin recursos.</p>}
      <ul className="evals">
        {data?.map((a) => (
          <li key={a.id} className="card paper">
            <p className="muted small">{a.question}</p>
            <p><strong>«{a.answer}»</strong> — {a.player_name ?? 'anónimo'} · {new Date(a.created_at).toLocaleString('es-ES')}</p>
            {a.comment && <p className="small">{a.comment}</p>}
            <div className="row wrap">
              <select aria-label="Categoría al aceptar" value={pick[a.id] ?? 'superviviente'} onChange={(ev) => setPick({ ...pick, [a.id]: ev.target.value as RarityId })}>
                {RARITY_TIERS.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.points})</option>)}
              </select>
              <Btn variant="paper" onClick={() => void resolve(a, 'aceptado')}>{status === 'aceptado' ? 'Cambiar categoría' : 'Aceptar'}</Btn>
              {status === 'pendiente' && <Btn variant="ghost" onClick={() => void resolve(a, 'rechazado')}>Rechazar</Btn>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Jugadores ────────────────────────────────────────────────
interface PlayerRow { id: string; name: string; character: string; banned: number; created_at: number; last_seen: number; games: number; best_daily: number | null }

function Players() {
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const { data, error, reload } = useAdmin<PlayerRow[]>(`/players?q=${encodeURIComponent(search)}`);
  async function patch(id: string, body: Record<string, unknown>) {
    await adminApi.call(`/players/${id}`, 'PATCH', body);
    reload();
  }
  return (
    <div>
      <form className="row admin-toolbar" onSubmit={(e) => { e.preventDefault(); setSearch(q); }}>
        <input placeholder="Nombre o id…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Btn type="submit" variant="paper">Buscar</Btn>
      </form>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      <table className="table">
        <thead><tr><th>Alias</th><th>Personaje</th><th>Partidas</th><th>Mejor diario</th><th>Última vez</th><th /></tr></thead>
        <tbody>
          {data?.map((p) => (
            <tr key={p.id} className={p.banned ? 'inactive' : ''}>
              <td>{p.name}<br /><small className="muted">{p.id.slice(0, 10)}…</small></td>
              <td>{p.character}</td>
              <td>{p.games}</td>
              <td>{p.best_daily ?? '—'}</td>
              <td>{new Date(p.last_seen).toLocaleString('es-ES')}</td>
              <td>
                <button className="link" onClick={() => { const n = prompt('Nuevo alias', p.name); if (n) void patch(p.id, { name: n }); }}>Renombrar</button>{' '}
                <button className="link danger" onClick={() => void patch(p.id, { banned: !p.banned })}>{p.banned ? 'Readmitir' : 'Bloquear'}</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">
        Bloquear impide jugar y oculta al jugador de las clasificaciones. No hay datos personales: solo alias e identificador anónimo.
      </p>
    </div>
  );
}
