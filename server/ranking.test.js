import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { once } from 'node:events';
import { ranking } from './ranking.js';
import { createServer } from './server.js';

let db, game, now, server, url;
beforeEach(async () => {
  now = Date.parse('2026-01-05T05:59:56.950Z');
  db = new DatabaseSync(':memory:');
  game = ranking(db, () => now);
  server = createServer(game).listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = `http://127.0.0.1:${server.address().port}/api/`;
});
afterEach(async () => {
  await new Promise(resolve => server.close(resolve));
  db.close();
});

async function call(path, body, player, status = 200, method = body === undefined ? 'GET' : 'POST', type = 'application/json', extra = {}) {
  const headers = { 'Content-Type': type, ...extra };
  if (player) headers.Authorization = `Bearer ${player.id}:${player.key}`;
  const res = await fetch(url + path, { method, headers, body: typeof body === 'string' ? body : JSON.stringify(body) });
  expect(res.status).toBe(status);
  expect(res.headers.get('cache-control')).toBe('no-store');
  expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  const data = await res.json();
  if (status >= 400) expect(data).toEqual({ error: expect.any(String) });
  return data;
}

it('scores at close, rolls over Monday at midnight in Costa Rica and retains personal bests', async () => {
  const p = await call('player', { name: 'Ñandú' });
  const first = await call('run', {}, p);
  now += 3000;
  const row = { place: 1, name: 'Ñandú', wins: 3 };
  expect(await call('score', { ...first, wins: 3 }, p)).toEqual({ week: row, all: row });
  const next = await call('run', {}, p);
  now += 100;
  expect(await call('ranking?period=week', undefined, p)).toEqual({ top: [], me: null });
  now += 1000;
  expect(await call('score', { ...next, wins: 1 }, p)).toEqual({ week: { ...row, wins: 1 }, all: row });
  await call('player', { name: 'José' }, p, 200, 'PATCH');
  expect(await call('ranking?period=all')).toEqual({ top: [{ ...row, name: 'José' }], me: null });
  await call('player', 'x'.repeat(2048), p, 413, 'DELETE');
  await call('player', '{', p, 400, 'DELETE');
  await call('run', undefined, p, 200, 'POST');
  await call('player', undefined, p, 200, 'DELETE');
  expect(db.prepare('SELECT count(*) AS n FROM runs').get().n).toBe(0);
  expect(game.board('all').top).toEqual([]);
  expect(game.board('week').top).toEqual([]);
  await call('run', {}, p, 401);
});

it('rejects bad identity, ownership, speed, wins and replay without consuming valid attempts', async () => {
  const p = await call('player', { name: 'José' });
  const other = await call('player', { name: 'José' });
  expect(p.key).not.toBe(other.key);
  expect(JSON.stringify(db.prepare('SELECT * FROM players').all())).not.toContain(p.key);
  await call('run', {}, null, 401);
  await call('player', undefined, { ...p, key: other.key }, 401, 'DELETE');
  const run = await call('run', {}, p);
  await call('score', { ...run, wins: 1 }, p, 400);
  now += 999;
  await call('score', { ...run, wins: 1 }, p, 400);
  now += 1;
  await call('score', { ...run, wins: 1 }, other, 400);
  for (const wins of [0, 1000, -1, 1.5, '2', null, true, 1e30]) await call('score', { ...run, wins }, p, 400);
  expect(game.board('all').top).toEqual([]);
  await call('score', { ...run, wins: 1 }, p);
  await call('score', { ...run, wins: 2 }, p, 400);
  expect(game.board('all').top.map(r => r.wins)).toEqual([1]);
});

it('expires abandoned runs and prunes them on opening another', () => {
  const { id } = game.create('Ana');
  const { run } = game.open(id);
  now += 86400000;
  expect(() => game.score(id, run, 1)).toThrow();
  game.open(id);
  expect(db.prepare('SELECT count(*) AS n FROM runs').get().n).toBe(1);
});

it('breaks simultaneous ties by first attainment and includes #51 separately', () => {
  const ids = Array.from({ length: 51 }, (_, i) => game.create(`Leo ${i}`).id);
  const once = id => {
    const { run } = game.open(id);
    now += 1000;
    game.score(id, run, 1);
  };
  ids.forEach(once);
  once(ids[0]);
  const { top, me } = game.board('all', ids[50]);
  expect(top).toHaveLength(50);
  expect(top[0].name).toBe('Leo 0');
  expect(me).toEqual({ place: 51, name: 'Leo 50', wins: 1 });
});

it('filters insults, links and confusables while preserving Spanish', async () => {
  const p = await call('player', { name: '  María  José ' });
  for (const name of ['x', 'a'.repeat(17), 'p ü t 4', 'mier da', 'gran_puta', 'coño', 'm13rda', 'F_u-cK', 'аna', 'a\u200bb', 'www punto com', 'foo.es', 'x.com', 'mi.sitio', 'p.u.t.a', '..', 'https://x', 22]) {
    await call('player', { name }, p, 400, 'PATCH');
  }
  expect(game.list()).toEqual([{ id: p.id, name: 'María José' }]);
  for (const name of ['Vergara', 'Pichardo', 'Computadora', 'Icono', 'Toño', 'Marco Noguera', 'L. Diego', 'L.Diego', 'J.D. Mora', 'Sra. Luz']) await call('player', { name }, p, 200, 'PATCH');
  await call('player', { name: 'Vergara puta' }, p, 400, 'PATCH');
});

it('reports an internal failure in the log and says nothing about it to the caller', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const { id, key } = await call('player', { name: 'Ana' });
  db.exec('DROP TABLE runs');
  expect(await call('run', {}, { id, key }, 500)).toEqual({ error: 'Internal Server Error' });
  expect(log).toHaveBeenCalledOnce();
  expect(JSON.stringify(log.mock.calls)).not.toContain(key);
  log.mockRestore();
});

it('rejects malformed or oversized input, non JSON and unknown routes', async () => {
  await call('player', '{', null, 400);
  await call('player', 'null', null, 400);
  await call('player', { name: 'Ana', padding: 'a'.repeat(2048) }, null, 413);
  await call('player', { name: 'Ana' }, null, 415, 'POST', 'text/plain');
  await call('ranking?period=bad', undefined, null, 400);
  await call('missing', undefined, null, 404);
  expect(game.list()).toEqual([]);
  expect(server.requestTimeout).toBeLessThanOrEqual(15000);
});

it('limits by socket unless the proxy is explicitly trusted', async () => {
  for (const trustProxy of [false, true]) {
    await new Promise(resolve => server.close(resolve));
    server = createServer(game, { limit: 1, trustProxy }).listen(0, '127.0.0.1');
    await once(server, 'listening');
    url = `http://127.0.0.1:${server.address().port}/api/`;
    for (const ip of ['192.0.2.1', '192.0.2.2']) {
      await call('ranking?period=all', undefined, null, trustProxy || ip.endsWith('1') ? 200 : 429, 'GET', 'application/json', { 'X-Forwarded-For': ip });
    }
  }
});
