import { test, expect } from 'vitest';
import { addCopy, copies, readMurals, place, sizes, initial } from './murals.js';

test.each([0.6, 0.85, 1.2, ...sizes])('all edges at size %s', size => {
  const r = size / 2;
  expect(place(-9, -8, size)).toEqual({ x: -1.95 + r, y: r, size });
  expect(place(9, 8, size)).toEqual({ x: 1.95 - r, y: 2.4 - r, size });
  expect(place(0, 1.2, size)).toEqual({ x: 0, y: 1.2, size });
});

const owned = [{ id: 'olas', type: 'graffiti' }];
const read = murals => readMurals({ murals }, owned);

test('legacy selection, all preset sizes and independent turned copies', () => {
  expect(readMurals({ graffiti: 'olas' }, owned)).toEqual({ olas: initial('olas') });
  const wall = { olas: initial('olas'), 'olas:2': place(0, 1, 0.6), 'olas:3': place(1, 1, 1.2),
    'olas:4': { x: 0, y: 1, size: 0.736, turn: 315 } };
  expect(read(wall)).toEqual(wall);
});

test('clamps size and rotated corners, wraps both ways and snaps near upright', () => {
  expect(place(0, 1, -1).size).toBe(0.4);
  expect(place(0, 1, 9).size).toBe(2);
  // Turned, the largest one that still fits between the floor and the top of the wall.
  expect(place(0, 1, 9, 45).size).toBe(1.69);
  expect(read({ olas: place(0, 1, 9, 45) })).toEqual({ olas: place(0, 1, 9, 45) });
  const edge = place(9, -9, 1.2, 765);
  expect(edge).toMatchObject({ size: 1.2, turn: 45 });
  expect(edge.y).toBeCloseTo(0.6 * Math.SQRT2);
  expect(edge.x).toBeCloseTo(1.95 - edge.y);
  expect(read({ olas: edge })).toEqual({ olas: edge });
  expect(place(0, 1, 1, -405.2).turn).toBe(315);
  expect(place(0, 1, 1, 358)).toEqual(place(0, 1, 1));
});

test('rejects malformed saves and protruding rotated corners', () => {
  const base = { x: 0, y: 1, size: 0.85 };
  for (const turn of [null, '90', NaN, Infinity, -1, 360, 1.2]) expect(read({ olas: { ...base, turn } })).toEqual({});
  for (const size of [null, '1', NaN, Infinity, 0.399, 2.001]) expect(read({ olas: { ...base, size } })).toEqual({});
  expect(read({ olas: { ...base, y: 0.43, turn: 45 } })).toEqual({});
});

test('initial placement is valid', () => {
  const { x, y, size } = initial('alas');
  expect(place(x, y, size)).toEqual({ x, y, size });
});

test('independent slots, five per design and twelve per wall, even on load', () => {
  const wall = {};
  const ids = ['olas', 'alas', 'brote'];
  for (const id of ids) for (let n = 0; n < 6; n++) addCopy(wall, id);
  expect(ids.map(id => copies(wall, id).length)).toEqual([5, 5, 2]);
  const owned = ids.map(id => ({ id, type: 'graffiti' }));
  expect(readMurals({ murals: { ...wall, 'olas:6': initial('olas'), 'brote:3': initial('brote') } }, owned)).toEqual(wall);
  const first = wall.olas;
  wall['olas:2'] = place(1, 1, 1.2);
  delete wall['olas:3'];
  expect(addCopy(wall, 'olas')).toBe('olas:3');
  expect(wall.olas).toEqual(first);
  expect(wall['olas:2']).toEqual(place(1, 1, 1.2));
});
