import { expect, test, vi } from 'vitest';
import { createRanking } from './ranking.js';

function setup(...responses) {
  const storage = new Map([['la-cuarta', 'game']]);
  const request = vi.fn(async () => Response.json(responses.shift()));
  const client = createRanking(request, { getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v), removeItem: k => storage.delete(k) });
  return { client, request, storage };
}
const player = { id: 'abc', key: 'xyz' };
const row = { name: 'Sol', place: 2, wins: 3 };

test('only a registered player opens a run; finishing waits for its own run', async () => {
  const { client, request, storage } = setup(player, { run: 'one' }, { week: row, all: row }, { ok: true }, { ok: true });
  expect(client.start()).toBeNull();
  await client.save('Sol');
  const finish = client.start();
  expect(request).toHaveBeenCalledTimes(2);
  expect(await finish(3)).toEqual(row);
  expect(request.mock.calls[2]).toMatchObject(['/api/score', { headers: { Authorization: 'Bearer abc:xyz' }, body: JSON.stringify({ run: 'one', wins: 3 }) }]);
  await client.save('Luna');
  expect(client.name()).toBe('Luna');
  await client.remove();
  expect(storage).toEqual(new Map([['la-cuarta', 'game']]));
});

test('a refused or blank nickname never deletes the profile', async () => {
  const { client, request } = setup(player);
  await client.save('Sol');
  request.mockResolvedValueOnce(new Response(null, { status: 400 }));
  expect(await client.save('http')).toEqual({ error: 400 });
  expect(await client.save(' ')).toEqual({ error: 400 });
  expect(client.name()).toBe('Sol');
  expect(request).toHaveBeenCalledTimes(2);
});

test('a late opening cannot score for the next identity', async () => {
  const { client, request } = setup(player, { run: 'one' }, { ok: true });
  await client.save('Sol');
  const finish = client.start();
  await client.remove();
  expect(await finish(2)).toBeNull();
  expect(request).toHaveBeenCalledTimes(3);
});

test('zero wins refreshes weekly best without scoring', async () => {
  const { client, request } = setup(player, { run: 'one' }, { top: [row], me: row });
  await client.save('Sol');
  expect(await client.start()(0)).toEqual(row);
  expect(request.mock.lastCall[0]).toBe('/api/ranking?period=week');
});

test('failed start, malformed response, rate limit and blocked storage are ordinary results', async () => {
  const { client, request } = setup(player, {});
  await client.save('Sol');
  request.mockRejectedValueOnce(new Error());
  expect(await client.start()(3)).toBeNull();
  expect(await client.list('all')).toEqual({ error: 'offline' });
  request.mockResolvedValueOnce(new Response(null, { status: 429 }));
  expect(await client.list('week')).toEqual({ error: 429 });
  expect(createRanking(request, {}).start()).toBeNull();
});

test('sync is opt-in, serialized, takes before sending and survives rename', async () => {
  const { client, request } = setup(player, { code: 'ABC' }, { ok: true }, { save: { best: 4 } }, { ok: true }, { save: { best: 5 } });
  await client.save('Sol');
  let best = 0;
  const sync = () => client.sync(() => ({ best }), remote => { best = remote.best + 1; });
  await sync();
  expect(request).toHaveBeenCalledTimes(1);
  expect(await client.link()).toEqual({ code: 'ABC' });
  await client.save('Luna');
  expect(client.synced()).toBe(true);
  await Promise.all([sync(), sync()]);
  expect(request.mock.lastCall).toMatchObject(['/api/save', { method: 'PUT', body: '{"save":{"best":5}}' }]);
  await client.sync(() => ({ best }), () => {});
  expect(request).toHaveBeenCalledTimes(6);
});

test('join sends the old identity and stale saves cannot cross identities', async () => {
  const { client, request } = setup(player, { code: 'ABC' }, { id: 'new', key: 'other', name: 'Mar' }, { ok: true });
  await client.save('Sol');
  await client.link();
  let respond;
  request.mockImplementationOnce(() => new Promise(resolve => { respond = resolve; }));
  const take = vi.fn();
  const syncing = client.sync(() => ({}), take);
  await client.join('XYZ');
  respond(Response.json({ save: { best: 2 } }));
  await syncing;
  expect(take).not.toHaveBeenCalled();
  expect(request.mock.calls[3]).toMatchObject(['/api/join', { headers: { Authorization: 'Bearer abc:xyz' } }]);
  expect(client.name()).toBe('Mar');
  expect(client.synced()).toBe(true);
  await client.alone();
  expect(request.mock.lastCall).toMatchObject(['/api/devices', { method: 'DELETE' }]);
});

test.each([429, 503, 'offline'])('retry a pending score after %s until definitive rejection', async status => {
  const { client, request, storage } = setup(player, { run: 'one' }, { top: [], me: null });
  await client.save('Sol');
  const finish = client.start();
  if (status === 'offline') request.mockRejectedValueOnce(new Error());
  else request.mockResolvedValueOnce(new Response(null, { status }));
  expect(await finish(4)).toEqual({ pending: true });
  request.mockResolvedValueOnce(new Response(null, { status: 400 }));
  await client.list('week');
  expect(request.mock.calls[3]).toMatchObject(['/api/score', { body: '{"run":"one","wins":4}' }]);
  expect(storage.size).toBe(2);
});

test('only the strongest pending run survives retries and deleting the profile clears it', async () => {
  const { client, request, storage } = setup(player, { run: 'first' }, { run: 'second' }, { ok: true });
  await client.save('Sol');
  const first = client.start();
  const second = client.start();
  request.mockRejectedValueOnce(new Error()).mockRejectedValueOnce(new Error());
  await first(8);
  await second(3);
  request.mockRejectedValueOnce(new Error());
  await client.retry();
  expect(request.mock.lastCall[1].body).toBe('{"run":"first","wins":8}');
  await client.remove();
  expect(storage).toEqual(new Map([['la-cuarta', 'game']]));
});

test('a new device joins anonymously and uploads its first save only after success', async () => {
  const { client, request } = setup({ ...player, name: 'Sol' }, { save: null }, { ok: true });
  request.mockResolvedValueOnce(new Response(null, { status: 400 }));
  expect(await client.join('wrong')).toEqual({ error: 400 });
  expect(client.synced()).toBe(false);
  expect(await client.join('ABC')).toEqual({ ok: true });
  expect(request.mock.lastCall[1].headers.Authorization).toBeUndefined();
  const take = vi.fn();
  await client.sync(() => ({ best: 3 }), take);
  expect(take).not.toHaveBeenCalled();
  expect(request.mock.lastCall[1].body).toBe('{"save":{"best":3}}');
});

test('the progress of the previous identity is confirmed only once this device keeps it', async () => {
  const inherited = [{ seq: 4, save: { best: 7, coin: 'luna', styled: 99 } }, { seq: 9, save: { best: 8 } }];
  const saved = { save: { best: 9 }, inherited };
  const { client, request } = setup(player, { id: 'new', key: 'other', name: 'Luna' }, saved, saved, { ok: true });
  await client.save('Sol');
  await client.join('AAAA-AAAA');
  await client.sync(() => ({ best: 9 }), remote => remote.best !== 8);
  expect(request).toHaveBeenCalledTimes(3);
  const take = vi.fn();
  await client.sync(() => ({ best: 9 }), take);
  expect(take.mock.calls).toEqual([[{ best: 9 }], [{ best: 7 }], [{ best: 8 }]]);
  expect(JSON.parse(request.mock.lastCall[1].body)).toEqual({ save: { best: 9 }, joined: 9 });
});

test('a streak that cannot be sent yet stops the joining instead of being lost', async () => {
  const { client, request, storage } = setup(player, { run: 'one' });
  await client.save('Sol');
  const finish = client.start();
  await Promise.resolve();
  request.mockRejectedValue(new Error());
  expect(await finish(5)).toEqual({ pending: true });
  const before = new Map(storage);
  expect(await client.join('AAAA-AAAA')).toEqual({ error: 'offline' });
  expect(storage).toEqual(before);
  expect(request.mock.calls.some(([path]) => path === '/api/join')).toBe(false);
});

test('a request of the old identity rejected during a join does not lose the new one', async () => {
  const { client, request } = setup(player);
  await client.save('Sol');
  let answer;
  request.mockImplementation(path => path === '/api/join'
    ? new Promise(resolve => { answer = resolve; })
    : Promise.resolve(new Response(null, { status: 401 })));
  const joining = client.join('AAAA-AAAA');
  await vi.waitFor(() => expect(answer).toBeDefined());
  expect(await client.list('week')).toEqual({ error: 401 });
  answer(Response.json({ id: 'new', key: 'other', name: 'Luna' }));
  expect(await joining).toEqual({ ok: true });
  expect(client.name()).toBe('Luna');
  // Outside a join, a rejected identity is forgotten as always.
  await client.list('week');
  expect(client.name()).toBeUndefined();
});
