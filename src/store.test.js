import { test, expect } from 'vitest';
import { load, save } from './store.js';

const defaults = {
  coin: 'cuarta', tutorial: false, streak: 0, daily: { last: null, stars: 0, streak: 0, best: 0 },
  mode: 'practice', control: 'aim', sound: false, best: 0, progress: {}, awards: [], counts: { throws: 0, wins: 0 }, rival: null };
test.each([null, '{', 'null', '[]', '{"mode":2,"sound":"true","control":0,"best":3.5}'])('safe defaults for %s', raw => {
  expect(load({ getItem: () => raw })).toEqual(defaults);
});
test('blocked access does not prevent play', () => {
  const deny = () => { throw Error(); };
  expect(load({ getItem: deny })).toEqual(defaults);
  expect(() => save(defaults, { setItem: deny })).not.toThrow();
});
test('unknown fields are discarded', () => {
  let raw;
  const settings = { ...defaults, mode: 'duel', control: 'flick', sound: true, best: 12 };
  save({ ...settings, other: true }, { setItem: (_, value) => { raw = value; } });
  expect(JSON.parse(raw)).toEqual(settings);
  expect(load({ getItem: () => raw })).toEqual(settings);
});
test('a negative record is ignored', () => {
  expect(load({ getItem: () => '{"best":-2}' }).best).toBe(0);
});

test('saves new records and an earned coin', () => {
  const data = { ...defaults, coin: 'cafe', awards: ['beto'], tutorial: true, streak: 9,
    daily: { last: '2028-02-29', stars: 2, streak: 1, best: 4 } };
  let raw;
  save(data, { setItem: (_, value) => { raw = value; } });
  expect(load({ getItem: () => raw })).toEqual(data);
});

test.each([['2027-02-29', 1, 1], ['2026-01-01', 4, 1], ['2026-01-01', 3, -1]])(
  'rejects invalid daily %s, locked coin and malformed records', (last, stars, streak) => {
    const data = { coin: 'cafe', tutorial: 1, streak: 1.5, daily: { last, stars, streak } };
    expect(load({ getItem: () => JSON.stringify(data) })).toEqual(defaults);
  },
);

test('old records survive', () => {
  expect(load({ getItem: () => '{"best":13}' })).toEqual({ ...defaults, best: 13 });
});
test('filters corrupt progress, counts and ids', () => {
  const raw = JSON.stringify({ progress: { unknown: 2, 'barrio-1': 4 }, awards: ['first','first',0], counts: { throws: -1, wins: 3.5 }, rival: 'unknown' });
  expect(load({ getItem: () => raw })).toEqual({ ...defaults, awards: ['first'] });
});

test('saves earned stars, trophies, counts and the selected opponent', () => {
  const settings = { ...defaults, progress: { 'barrio-1': 3 }, awards: ['first'], counts: { throws: 8, wins: 1 }, rival: 'luz' };
  let raw;
  save(settings, { setItem: (_, value) => { raw = value; } });
  expect(load({ getItem: () => raw })).toEqual(settings);
});
