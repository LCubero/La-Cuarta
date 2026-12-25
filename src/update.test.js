import { expect, test, vi } from 'vitest';
import { updates } from './update.js';

const answer = (body, ok = true) => vi.fn(async () => ({ ok, json: async () => body }));

test('only a different published version counts as an update', async () => {
  expect(await updates('0.8.0', answer({ version: '0.8.1' }))()).toBe(true);
  expect(await updates('0.8.0', answer({ version: '0.8.0' }))()).toBe(false);
});

test.each([[{ version: 7 }], [null], [{}]])('a strange answer %o is not an update', async body => {
  expect(await updates('0.8.0', answer(body))()).toBe(false);
});

test('without network, or before versions existed, the game goes on as it was', async () => {
  expect(await updates('0.8.0', async () => { throw new Error('offline'); })()).toBe(false);
  expect(await updates('0.8.0', answer({ version: '9' }, false))()).toBe(false);
});

test('asks at most once every ten minutes and remembers an update', async () => {
  let now = 0;
  const fetcher = answer({ version: '0.8.0' });
  const check = updates('0.8.0', fetcher, () => now);
  await check();
  now = 9 * 60000;
  await check();
  expect(fetcher).toHaveBeenCalledTimes(1);
  now = 10 * 60000;
  fetcher.mockResolvedValue({ ok: true, json: async () => ({ version: '0.9.0' }) });
  expect(await check()).toBe(true);
  expect(await check()).toBe(true);
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(fetcher).toHaveBeenLastCalledWith('./version.json', { cache: 'no-store' });
});
