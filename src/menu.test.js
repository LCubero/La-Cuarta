import { expect, test } from 'vitest';
import { shelves, continuation, nearest } from './menu.js';
import { LEVELS } from './levels.js';

test('split large groups without mixing or losing designs', () => {
  const items = Array.from({ length: 17 }, (_, id) => ({ id, group: 'Pared' }));
  const groups = shelves([...items, { group: 'Otra' }]);
  expect(groups.map(g => g.items.length)).toEqual([6, 6, 5, 1]);
  expect(groups.flatMap(g => g.items).slice(0, 17)).toEqual(items);
});
test('continue at the first playable unfinished challenge, then improve stars', () => {
  expect(continuation({})).toBe(LEVELS[0]);
  const progress = Object.fromEntries(LEVELS.map(l => [l.id, 3]));
  progress[LEVELS[1].id] = 1;
  expect(continuation(progress)).toBe(LEVELS[1]);
  delete progress[LEVELS[9].id];
  expect(continuation(progress)).toBe(LEVELS[9]);
});
test('won first, then nearest by fraction, then unmeasured', () => {
  const list = nearest([{ id: 'a' }, { id: 'b', key: 'wins', goal: 100 }, { id: 'c', key: 'wins', goal: 25 }, { id: 'd' }], ['d'], { wins: 7 });
  expect(list.map(a => a.id)).toEqual(['d', 'c', 'b', 'a']);
  expect(list[1].now).toBe(7);
});
