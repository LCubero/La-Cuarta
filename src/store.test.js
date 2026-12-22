import { test, expect } from 'vitest';
import { load, save } from './store.js';

const defaults = { mode: 'practice', control: 'aim', sound: false, best: 0 };
test.each([null, '{', 'null', '[]', '{"mode":2,"sound":"true","control":0,"best":3.5}'])('safe defaults for %s', raw => {
  expect(load({ getItem: () => raw })).toEqual(defaults);
});
test('blocked access does not prevent play', () => {
  const deny = () => { throw Error(); };
  expect(load({ getItem: deny })).toEqual(defaults);
  expect(() => save(defaults, { setItem: deny })).not.toThrow();
});
test('only settings and the practice record round trip', () => {
  let raw;
  const settings = { mode: 'duel', control: 'flick', sound: true, best: 12 };
  save({ ...settings, other: true }, { setItem: (_, value) => { raw = value; } });
  expect(JSON.parse(raw)).toEqual(settings);
  expect(load({ getItem: () => raw })).toEqual(settings);
});
test('a negative record is ignored', () => {
  expect(load({ getItem: () => '{"best":-2}' }).best).toBe(0);
});
