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
