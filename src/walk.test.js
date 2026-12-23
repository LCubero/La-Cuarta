import { expect, test } from 'vitest';
import { FROM, SIDE, sideAt } from './shot.js';
import { walk, pullSide } from './walk.js';

test('walking respects all four limits', () => {
  expect(walk(FROM, -5, -5)).toEqual({ ...FROM, x: -SIDE, z: 1.5 });
  expect(walk(FROM, 5, 5)).toEqual({ ...FROM, x: SIDE, z: 3.9 });
});

test('a common distance still allows sideways steps', () => {
  expect(walk(FROM, 0.2, 1, { z: 3 })).toEqual({ ...FROM, x: 0.2, z: 3 });
});

test.each([0, 100, 350])('relative pull starting at %i px', start => {
  expect(pullSide(-1, start, start, 400)).toBe(-1);
  expect(pullSide(-1, start, start + 40, 400)).toBeCloseTo(-1 + sideAt(0.6));
});

test('long pulls cross the centre and stop at the yard edges', () => {
  expect(pullSide(-SIDE, 0, 400, 400)).toBe(SIDE);
  expect(pullSide(SIDE, 400, 0, 400)).toBe(-SIDE);
});
