import { expect, test } from 'vitest';
import { COINS, progressOf, unlocked } from './collection.js';

test('only the first coin is free', () => {
  expect(unlocked({})).toEqual(['cuarta']);
  expect(COINS.map(c => c.id)).toEqual('cuarta colibri carreta cafe tucan marimba volcan tren orquidea sol'.split(' '));
});

test('stars count only regular challenges', () => {
  const prefs = { progress: { 'barrio-1': 2, other: 3 } };
  expect(progressOf(COINS[1], prefs)).toEqual({ now: 2, goal: 3 });
  prefs.progress['barrio-2'] = 1;
  expect(unlocked(prefs)).toContain('colibri');
});

test.each([['yard', 'carreta'], ['beto', 'cafe'], ['memo', 'marimba'], ['luz', 'orquidea']])(
  '%s unlocks %s', (award, id) => expect(unlocked({ awards: [award] })).toEqual(['cuarta', id]),
);

test('records and consecutive days', () => {
  expect(unlocked({ streak: 10, daily: { streak: 1, best: 3 } })).toEqual(['cuarta', 'tucan', 'volcan', 'tren']);
});

test('new dies only appear after purchase', () => {
  expect(unlocked({ owned: ['estrella', 'ancla'] })).toEqual(['cuarta', 'estrella', 'ancla']);
});
