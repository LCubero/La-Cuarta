import { test, expect } from 'vitest';
import { balance, buy, SHOP } from './shop.js';
import { LEVELS } from './levels.js';
import { unlocked } from './collection.js';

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

test('all eleven items fit the regular challenges', () => {
  expect(new Set(SHOP.map(i => i.id)).size).toBe(11);
  expect(SHOP.reduce((sum, i) => sum + i.price, 0)).toBeLessThanOrEqual(84);
});

test.each([['coin', 'luna'], ['trail', 'hielo']])('equips a purchased %s', (type, id) => {
  const prefs = { progress };
  expect(buy(prefs, id)).toBe(true);
  expect(prefs[type]).toBe(id);
});
