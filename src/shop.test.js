import { AWARDS } from './awards.js';
import { test, expect } from 'vitest';
import { balance, buy, FRESH, isNew, SHOP } from './shop.js';
import { LEVELS } from './levels.js';
import { catalogue, unlocked } from './collection.js';

const progress = Object.fromEntries(LEVELS.slice(0, 15).map(l => [l.id, 3]));

test('balance charges each purchase once and never shows debt', () => {
  expect(balance({ progress, owned: ['luna', 'luna'] })).toBe(41);
  expect(balance({ owned: ['luna'] })).toBe(0);
});

test.each([
  ['unknown', { progress }, 'fake'],
  ['already owned', { progress, owned: ['luna'] }, 'luna'],
  ['too expensive', { progress: { 'barrio-1': 3 } }, 'luna'],
])('refuses %s without mutation', (_, prefs, id) => {
  const before = structuredClone(prefs);
  expect(buy(prefs, id)).toBe(false);
  expect(prefs).toEqual(before);
});

test('spending below the unlock threshold keeps earned coins', () => {
  const prefs = { progress };
  expect(buy(prefs, 'luna')).toBe(true);
  expect(balance(prefs)).toBe(41);
  expect(unlocked(prefs)).toEqual(['cuarta', 'colibri', 'sol', 'luna']);
});

test('all items fit the challenge and award budget', () => {
  expect(new Set(SHOP.map(i => i.id)).size).toBe(181);
  expect(SHOP.reduce((sum, i) => sum + i.price, 0)).toBeLessThanOrEqual(LEVELS.length * 3 + AWARDS.length * 2);
});

test.each([['coin', 'luna'], ['trail', 'hielo'], ['footprint', 'arena']])('equips a purchased %s', (type, id) => {
  const prefs = { progress };
  expect(buy(prefs, id)).toBe(true);
  expect(prefs[type]).toBe(id);
});

test('old and new awards pay once without changing challenge unlocks', () => {
  expect(balance({ awards: ['first','quarter','quarter','unknown'] })).toBe(4);
  const owned = ['luna','pez','rayo','gato','hielo','brasa','menta','olas','sierra','brote','alas'];
  expect(balance({ owned, awards: ['first'] })).toBe(0);
  const full = Object.fromEntries(LEVELS.map(l => [l.id, 3]));
  const prefs = { progress: full, owned, awards: AWARDS.map(a => a.id) };
  expect(balance(prefs)).toBe(162 + 2 * AWARDS.length - 24);
  for (const item of SHOP) if (item.price && !owned.includes(item.id)) expect(buy(prefs, item.id)).toBe(true);
  expect(prefs.owned).toEqual(expect.arrayContaining(owned));
});

test('only what was never looked at is new, and every new id exists', () => {
  const items = ['coin', 'trail', 'graffiti', 'footprint'].flatMap(catalogue);
  for (const id of FRESH) expect(items.filter(i => i.id === id), id).toHaveLength(1);
  expect(items.filter(i => isNew(i, { seen: [] })).map(i => i.id)).toEqual(FRESH);
  expect(items.filter(i => isNew(i, { seen: FRESH }))).toEqual([]);
  // Owning it changes nothing: it stops being new when it is seen.
  expect(isNew({ id: FRESH[0] }, { seen: [], owned: FRESH })).toBe(true);
});
