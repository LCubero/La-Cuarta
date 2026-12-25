import { test, expect } from 'vitest';
import { addCopy, copies, readMurals, place, sizes, initial } from './murals.js';

test.each(sizes)('all edges at size %s', size => {
  const r = size / 2;
  expect(place(-9, -8, size)).toEqual({ x: -1.95 + r, y: r, size });
  expect(place(9, 8, size)).toEqual({ x: 1.95 - r, y: 2.4 - r, size });
  expect(place(0, 1, size)).toEqual({ x: 0, y: 1, size });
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
