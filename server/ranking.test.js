import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { once } from 'node:events';
import http from 'node:http';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ranking } from './ranking.js';
import { backup, createServer } from './server.js';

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

async function behindProxy(options) {
  await new Promise(resolve => server.close(resolve));
  server = createServer(game, { trustProxy: true, ...options }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = `http://127.0.0.1:${server.address().port}/api/`;
  return (ip, status, path = 'ranking?period=all', body) =>
    call(path, body, null, status, undefined, undefined, { 'X-Forwarded-For': ip });
}

it('counts a whole IPv6 network as one address, and each IPv4 apart', async () => {
  const from = await behindProxy({ limit: 1 });
  await from('2001:db8:0:1::1', 200);
  for (const same of ['2001:db8:0:1::2', '2001:0DB8:0000:0001:ffff:1:2:3', '2001:db8::1:0:0:0:9']) await from(same, 429);
  await from('2001:db8:0:2::1', 200);
  await from('::ffff:192.0.2.1', 200);
  await from('192.0.2.1', 429);
  await from('::ffff:192.0.2.2', 200);
  // The same addresses, written in other valid ways.
  for (const same of ['::ffff:c000:201', '0:0:0:0:0:ffff:192.0.2.1', '::FFFF:C000:0202']) await from(same, 429);
  await from('::ffff:c000:203', 200);
  await from('2001:db8::1:2:3:192.0.2.1', 429);
  await from('::1', 200);
  await from('::', 429);
  await from('2001:db8::', 200);
  await from('fe80::1%eth0', 200);
  await from('fe80::2', 429);
});

it('allows twenty new players per address every ten minutes, without counting rejected names', async () => {
  const from = await behindProxy();
  await from('192.0.2.1', 400, 'player', { name: '?' });
  // At once: none may slip in while the others are being read.
  const made = await Promise.all(Array.from({ length: 25 }, () => fetch(url + 'player', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '192.0.2.1' }, body: '{"name":"Ana"}',
  }).then(res => res.status)));
  expect(made.filter(status => status === 200)).toHaveLength(20);
  expect(made.filter(status => status === 429)).toHaveLength(5);
  expect(total('players')).toBe(20);
  await from('192.0.2.1', 200);
  await from('192.0.2.2', 200, 'player', { name: 'Ana' });
  const later = Date.now() + 600000;
  const time = vi.spyOn(Date, 'now').mockReturnValue(later);
  try { await from('192.0.2.1', 200, 'player', { name: 'Ana' }); } finally { time.mockRestore(); }
});

it('stops growing at its largest size, keeps what it had and still lets a player leave', () => {
  game = ranking(db, () => now, 200000);
  const { id } = game.create('Sol');
  game.store(id, { best: 1 });
  const others = [];
  expect(() => {
    for (let i = 0; i < 100; i++) {
      others.push(game.create('Luna').id);
      game.store(others.at(-1), { x: 'a'.repeat(8000) });
    }
  }).toThrow(/full/);
  const { page_count: pages } = db.prepare('PRAGMA page_count').get();
  const { page_size: bytes } = db.prepare('PRAGMA page_size').get();
  expect(pages * bytes).toBeLessThanOrEqual(200000);
  expect(game.saved(id).save).toEqual({ best: 1 });
  game.remove(others[0]);
  expect(game.list().some(player => player.id === others[0])).toBe(false);
  const large = { x: 'b'.repeat(8000) };
  game.store(id, large);
  expect(game.saved(id).save).toEqual(large);
});

it('answers 500 when it is full, undoes a join halfway and goes on once there is room', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const p = await call('player', { name: 'Sol' });
    const other = await call('player', { name: 'Luna' });
    const save = { x: 'a'.repeat(8000) };
    await call('save', { save }, other, 200, 'PUT');
    const spare = await call('player', { name: 'Mar' });
    await call('save', { save }, spare, 200, 'PUT');
    const { code } = await call('link', {}, p);
    const { page_count: pages } = db.prepare('PRAGMA page_count').get();
    db.prepare(`PRAGMA max_page_count = ${pages}`).get();
    expect(await call('save', { save }, p, 500, 'PUT')).toEqual({ error: 'Internal Server Error' });
    await call('join', { code }, other, 500);
    expect(await call('save', undefined, p)).toEqual({ save: null, inherited: [] });
    expect(await call('save', undefined, other)).toEqual({ save, inherited: [] });
    expect(total('devices')).toBe(0);
    await call('ranking?period=all');
    await call('player', undefined, spare, 200, 'DELETE');
    const joined = await call('join', { code }, other);
    expect((await call('save', undefined, joined)).inherited).toMatchObject([{ save }]);
  } finally { log.mockRestore(); }
});

const play = (id, wins) => {
  const { run } = game.open(id);
  now += wins * 1000;
  return game.score(id, run, wins);
};
const total = table => db.prepare(`SELECT count(*) AS n FROM ${table}`).get().n;

it('keeps only the best streak ever and the best of the week of each player', () => {
  const { id } = game.create('Ana');
  now = Date.parse('2026-01-07T12:00:00Z');
  for (const wins of [3, 9, 4, 9]) play(id, wins);
  expect(total('scores')).toBe(1);
  now += 7 * 86400000;
  for (const wins of [2, 5, 1]) play(id, wins);
  expect(total('scores')).toBe(2);
  expect(game.board('all').top).toEqual([{ place: 1, name: 'Ana', wins: 9 }]);
  expect(game.board('week').top).toEqual([{ place: 1, name: 'Ana', wins: 5 }]);
});

it('connects another device with a code of one use that lasts ten minutes', async () => {
  const pc = await call('player', { name: 'Sol' });
  await call('link', {}, null, 401);
  const old = await call('link', {}, pc);
  const { code } = await call('link', {}, pc);
  expect(code).toMatch(/^[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
  expect(JSON.stringify(db.prepare('SELECT * FROM links').all())).not.toContain(code);
  for (const bad of [old.code, 'AAAA-AAAA', '', null]) await call('join', { code: bad }, null, 400);
  await call('join', { code }, pc, 400); // its own code
  const phone = await call('join', { code: ` ${code.toLowerCase().replace('-', ' ')} ` });
  expect(phone).toEqual({ id: pc.id, key: expect.stringMatching(/^[a-f0-9]{64}$/), name: 'Sol' });
  expect(phone).not.toMatchObject(pc);
  await call('join', { code }, null, 400);
  await call('player', { name: 'Luna' }, phone, 200, 'PATCH');
  await call('player', { name: 'Sol' }, pc, 200, 'PATCH');
  const late = await call('link', {}, pc);
  now += 600000;
  expect(() => game.join(late.code)).toThrow('code');
});

it('joins the streaks of a device that already had a nickname, and drops its old identity', async () => {
  const a = await call('player', { name: 'Sol' });
  const b = await call('player', { name: 'Luna' });
  play(a.id, 3);
  play(b.id, 8);
  await call('save', { save: { best: 7 } }, b, 200, 'PUT');
  await call('save', { save: { best: 4 } }, a, 200, 'PUT');
  await call('join', await call('link', {}, a), b);
  // Kept until a device says it has joined it: its answer could get lost on the way.
  const { inherited: [{ seq }], ...rest } = await call('save', undefined, a);
  expect(rest).toEqual({ save: { best: 4 } });
  await call('save', { save: { best: 5 } }, a, 200, 'PUT');
  expect(await call('save', undefined, a)).toEqual({ save: { best: 5 }, inherited: [{ seq, save: { best: 7 } }] });
  await call('save', { save: { best: 7 }, joined: seq }, a, 200, 'PUT');
  expect(await call('save', undefined, a)).toEqual({ save: { best: 7 }, inherited: [] });
  expect(game.list()).toEqual([{ id: a.id, name: 'Sol' }]);
  expect(game.board('all').top).toEqual([{ place: 1, name: 'Sol', wins: 8 }]);
  expect(total('scores')).toBe(1);
  await call('run', {}, b, 401);
});

it('leaves only the device that asks connected, and deletes everything of the player', async () => {
  const pc = await call('player', { name: 'Sol' });
  const phone = await call('join', await call('link', {}, pc));
  await call('link', {}, phone);
  await call('devices', undefined, phone, 200, 'DELETE');
  await call('run', {}, pc, 401);
  await call('run', {}, phone);
  expect(total('links')).toBe(0);
  await call('save', { save: { best: 2 } }, phone, 200, 'PUT');
  await call('link', {}, phone);
  await call('player', undefined, phone, 200, 'DELETE');
  for (const table of ['players', 'devices', 'links', 'saves', 'inherited', 'runs', 'scores']) expect(total(table)).toBe(0);
});

it('stores the progress of its owner alone, with a limit of size', async () => {
  const p = await call('player', { name: 'Sol' });
  const other = await call('player', { name: 'Luna' });
  expect(await call('save', undefined, p)).toEqual({ save: null, inherited: [] });
  await call('save', { save: { best: 4 } }, p, 200, 'PUT');
  await call('save', { save: { best: 5 } }, p, 200, 'PUT');
  expect(await call('save', undefined, p)).toMatchObject({ save: { best: 5 } });
  expect(await call('save', undefined, other)).toEqual({ save: null, inherited: [] });
  for (const save of [null, [], 'x', 3]) await call('save', { save }, p, 400, 'PUT');
  await call('save', { save: {}, joined: 'x' }, p, 400, 'PUT');
  await call('save', { save: { x: 'a'.repeat(9000) } }, p, 413, 'PUT');
  await call('save', undefined, null, 401);
  expect(await call('save', undefined, p)).toMatchObject({ save: { best: 5 } });
});

it('allows ten attempts at a code per minute', async () => {
  for (let i = 0; i < 10; i++) await call('join', { code: 'AAAA-AAAA' }, null, 400);
  await call('join', { code: 'AAAA-AAAA' }, null, 429);
});

it('counts the attempts however the address is written', async () => {
  const attempt = path => new Promise((resolve, reject) => {
    const req = http.request(url, { path, method: 'POST', headers: { 'Content-Type': 'application/json' } }, res => {
      res.resume();
      resolve(res.statusCode);
    });
    req.on('error', reject);
    req.end('{"code":"AAAA-AAAA"}');
  });
  for (const path of ['/api\\join', '/api/./join', '/api/join?x=1']) {
    await new Promise(resolve => server.close(resolve));
    server = createServer(game).listen(0, '127.0.0.1');
    await once(server, 'listening');
    url = `http://127.0.0.1:${server.address().port}/api/`;
    for (let i = 0; i < 10; i++) expect(await attempt(path)).toBe(400);
    expect(await attempt(path)).toBe(429);
  }
});

it('backs up to three files in turn, each a whole database', () => {
  const dir = mkdtempSync(join(tmpdir(), 'l4-backup-'));
  try {
    game.create('Sol');
    for (let i = 0; i < 5; i++) {
      backup(db, dir, now);
      now += 86400000;
    }
    game.create('Luna');
    backup(db, dir, now);
    const counts = readdirSync(dir).map(f => {
      const copy = new DatabaseSync(join(dir, f), { readOnly: true });
      const { n } = copy.prepare('SELECT count(*) AS n FROM players').get();
      copy.close();
      return n;
    });
    expect(counts.sort()).toEqual([1, 1, 2]);
  } finally { rmSync(dir, { recursive: true }); }
});

it('a late confirmation never drops the progress of an identity that joined afterwards', async () => {
  const [a, b, c, d] = await Promise.all(['Sol', 'Luna', 'Mar', 'Rey'].map(name => call('player', { name })));
  for (const [i, who] of [b, c, d].entries()) await call('save', { save: { best: i + 1 } }, who, 200, 'PUT');
  await call('join', await call('link', {}, c), b); // c inherits first, so with the lowest number
  await call('join', await call('link', {}, a), d);
  const { inherited: [{ seq }] } = await call('save', undefined, a);
  await call('join', await call('link', {}, a), c);
  await call('save', { save: { best: 3 }, joined: seq }, a, 200, 'PUT');
  const { inherited } = await call('save', undefined, a);
  expect(inherited.map(i => i.save.best).sort()).toEqual([1, 2]);
});

it('tells the device that gave a code whether it is waiting, used or expired', async () => {
  const pc = await call('player', { name: 'Sol' });
  await call('link', undefined, null, 401);
  const { code } = await call('link', {}, pc);
  expect(await call('link', undefined, pc)).toEqual({ state: 'waiting' });
  await call('join', { code: 'AAAA-AAAA' }, null, 400);
  expect(await call('link', undefined, pc)).toEqual({ state: 'waiting' });
  await call('join', { code });
  expect(await call('link', undefined, pc)).toEqual({ state: 'used' });
  await call('link', {}, pc);
  now += 600000;
  expect(await call('link', undefined, pc)).toEqual({ state: 'expired' });
});
