import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { MultiSnapshot } from '@hdp/shared';
import { createApp } from '../src/app.js';
import { db } from '../src/db.js';

let server: Server;
let base = '';

beforeAll(async () => {
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
});
afterAll(() => server.close());

async function call<T>(token: string | null, method: string, path: string, body?: unknown): Promise<{ status: number; data: T }> {
  const res = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { 'x-player-token': token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: (await res.json()) as T };
}
const newPlayer = async (name: string) => (await call<{ token: string }>(null, 'POST', '/players', { name, character: 'nybu' })).data.token;

describe('multijugador por sondeo', () => {
  it('sala completa: crear, unirse, jugar 7 rondas y podio final', async () => {
    const a = await newPlayer('Ana');
    const b = await newPlayer('Beto');
    const created = await call<MultiSnapshot>(a, 'POST', '/multi/rooms', { name: 'Ana', character: 'natalia', skin: 'nebelung' });
    expect(created.status).toBe(200);
    expect(created.data.room.players[0]!.skin).toBe('nebelung');
    const code = created.data.room.code;
    expect(code).toMatch(/^[A-Z0-9]{5}$/);

    // Solo no se puede empezar
    expect((await call(a, 'POST', `/multi/rooms/${code}/start`)).status).toBe(409);
    const joined = await call<MultiSnapshot>(b, 'POST', `/multi/rooms/${code}/join`, { name: 'Beto', character: 'eric', skin: 'gamer' });
    expect(joined.data.room.players).toHaveLength(2);
    // Un aspecto que no es de ese personaje se sustituye por el clásico
    expect(joined.data.room.players.find((p) => p.name === 'Beto')!.skin).toBe('clasico');
    const picked = await call<MultiSnapshot>(b, 'POST', `/multi/rooms/${code}/pick`, { character: 'eric', skin: 'banano' });
    expect(picked.data.room.players.find((p) => p.name === 'Beto')!.skin).toBe('banano');
    // Solo el anfitrión empieza
    expect((await call(b, 'POST', `/multi/rooms/${code}/start`)).status).toBe(403);
    const started = await call<MultiSnapshot>(a, 'POST', `/multi/rooms/${code}/start`);
    expect(started.data.room.phase).toBe('question');
    // Nadie más puede entrar con la partida empezada
    const c = await newPlayer('Cris');
    expect((await call(c, 'POST', `/multi/rooms/${code}/join`, { name: 'Cris' })).status).toBe(409);

    for (let i = 0; i < 7; i++) {
      const s = (await call<MultiSnapshot>(a, 'GET', `/multi/rooms/${code}`)).data;
      expect(s.room.phase).toBe('question');
      expect(s.question!.index).toBe(i);
      const ra = await call<MultiSnapshot>(a, 'POST', `/multi/rooms/${code}/answer`, { index: i, text: 'Un paraguas con dientes' });
      expect(ra.status, JSON.stringify(ra.data)).toBe(200);
      expect(ra.data.myVerdict?.index).toBe(i);
      // Respuesta duplicada rechazada
      if (i === 0) expect((await call(a, 'POST', `/multi/rooms/${code}/answer`, { index: i, text: 'otra' })).status).toBe(409);
      if (i === 3) {
        // B no responde: se agota el tiempo (adelantamos el reloj de la sala)
        await db.run('UPDATE mp_rooms SET deadline = ? WHERE code = ?', Date.now() - 10_000, code);
      } else {
        await call(b, 'POST', `/multi/rooms/${code}/answer`, { index: i, text: '' });
      }
      const rev = (await call<MultiSnapshot>(b, 'GET', `/multi/rooms/${code}`)).data;
      expect(rev.room.phase).toBe('reveal');
      expect(rev.reveal!.rows).toHaveLength(2);
      if (i === 3) expect(rev.reveal!.rows.find((r) => r.name === 'Beto')!.verdict.timedOut).toBe(true);
      await db.run('UPDATE mp_rooms SET next_at = ? WHERE code = ?', Date.now() - 1, code);
    }
    const fin = (await call<MultiSnapshot>(a, 'GET', `/multi/rooms/${code}`)).data;
    expect(fin.room.phase).toBe('final');
    const ana = fin.final!.standings.find((p) => p.name === 'Ana')!;
    const beto = fin.final!.standings.find((p) => p.name === 'Beto')!;
    expect(beto.score).toBe(0);
    // Los puntos coinciden exactamente con los veredictos guardados en el servidor
    const sum = await db.one<{ s: number }>(
      "SELECT COALESCE(SUM((verdict::jsonb ->> 'points')::int), 0) AS s FROM mp_answers WHERE code = ? AND player_id = ?",
      code,
      created.data.you,
    );
    expect(ana.score).toBe(sum!.s);

    // Otra partida: vuelve al vestíbulo con marcadores a cero
    const again = await call<MultiSnapshot>(a, 'POST', `/multi/rooms/${code}/again`);
    expect(again.data.room.phase).toBe('lobby');
    expect(again.data.room.players.every((p) => p.score === 0)).toBe(true);
  });

  it('rechaza sondeos sin identidad o de quien no está en la sala', async () => {
    const a = await newPlayer('Ana');
    const x = await newPlayer('Intrusa');
    const code = (await call<MultiSnapshot>(a, 'POST', '/multi/rooms', { name: 'Ana' })).data.room.code;
    expect((await call(null, 'GET', `/multi/rooms/${code}`)).status).toBe(401);
    expect((await call(x, 'GET', `/multi/rooms/${code}`)).status).toBe(403);
    expect((await call(x, 'GET', '/multi/rooms/ZZZZZ')).status).toBe(404);
  });

  // Va el último: agota el cupo de un jugador.
  it('el límite global es por jugador: un grupo en la misma red (misma IP) no comparte cupo', async () => {
    const a = await newPlayer('Uno');
    const b = await newPlayer('Dos');
    let blocked = false;
    for (let i = 0; i < 160 && !blocked; i++) blocked = (await call(a, 'GET', '/config')).status === 429;
    expect(blocked).toBe(true);
    expect((await call(b, 'GET', '/config')).status).toBe(200);
  });
});
