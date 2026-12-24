import { test, expect } from 'vitest';
import { place, sizes, initial } from './murals.js';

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
