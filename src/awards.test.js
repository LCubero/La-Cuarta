import { expect, test } from 'vitest';
import { earned, AWARDS } from './awards.js';
import { LEVELS } from './levels.js';
import { RIVALS } from './rival.js';

const win = { type: 'throw', kind: 'cuarta', gap: 0.19, control: 'flick', from: { x: -0.5, z: 3 }, counts: { wins: 10 } };
test('only new achievements for a win', () => {
  const ids = earned([], win);
  expect(ids.sort()).toEqual(['first','far','side','tight','ten','flick'].sort());
  expect(earned(ids, win)).toEqual([]);
  expect(earned([], { ...win, kind: 'miss' })).toEqual([]);
});
test.each([[0.02,'close'],[0.18,'tight'],[0.2,'tight']])('gap %s earns %s', (gap, id) => {
  expect(earned([], { ...win, gap })).toContain(id);
});
test('touch is distinct from a measurement', () => {
  expect(earned([], { ...win, kind: 'touch' })).toContain('touch');
  expect(earned([], { ...win, kind: 'touch' })).not.toContain('tight');
});
test('finishing and perfecting a yard', () => {
  const progress = Object.fromEntries(LEVELS.slice(0,5).map(l => [l.id, 3]));
  expect(earned([], { type: 'level', progress })).toEqual(['yard','perfect']);
});
test('extra challenges cannot replace any of the first five', () => {
  const progress = Object.fromEntries([1,2,3,4,6,7].map(i => ['barrio-' + i, 3]));
  expect(earned([], { type: 'level', progress })).toEqual([]);
  progress['barrio-5'] = 1;
  expect(earned([], { type: 'level', progress })).toEqual(['yard']);
});
test('one award per rival', () => {
  const ids = RIVALS.flatMap(({ id }) => earned([], { type: 'duel', rival: id }));
  expect(new Set(ids).size).toBe(3);
  expect(new Set(AWARDS.map(a => a.id)).size).toBe(AWARDS.length);
});

test('one unfinished yard gives no yard trophy', () => {
  expect(earned([], { type: 'level', progress: { 'barrio-1': 3 } })).toEqual([]);
});
test('clearing the brick touch challenge gives its trophy', () => {
  expect(earned([], { type: 'level', progress: { 'estacion-4': 1 } })).toEqual(['brick']);
});
test('a human duel gives no rival trophy', () => {
  expect(earned([], { type: 'duel' })).toEqual([]);
});

test.each([
  ['quarter','wins',25], ['century','wins',100],
  ['bell','touches',5], ['chime','touches',25], ['concert','touches',50],
  ['trio','duels',3], ['champion','duels',10],
  ['spark','streak',5], ['flame','streak',10], ['blaze','streak',15],
  ['today','days',1], ['habit','days',3], ['sky','stars',45], ['galaxy','stars',105],
])('%s only at its record and only once', (id, key, goal) => {
  const event = n => ({
    type: 'records', counts: { [key]: n }, streak: key === 'streak' ? n : 0,
    daily: { best: key === 'days' ? n : 0 },
    progress: key === 'stars' ? Object.fromEntries(LEVELS.map((l,i) => [l.id, Math.max(0, Math.min(3, n - 3*i))])) : {},
  });
  expect(AWARDS.map(a => a.id)).toContain(id);
  expect(earned([], event(goal - 1))).not.toContain(id);
  expect(earned([], event(goal))).toContain(id);
  expect(earned([id], event(goal))).not.toContain(id);
});
