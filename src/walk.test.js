import { expect, test } from 'vitest';
import { FROM, MARK, SIDE } from './shot.js';
import { walk, steer } from './walk.js';

test('walking respects all four limits', () => {
  expect(walk(FROM, -5, -5)).toEqual({ ...FROM, x: -SIDE, z: 1.5 });
  expect(walk(FROM, 5, 5)).toEqual({ ...FROM, x: SIDE, z: 3.9 });
});

test('a common distance still allows sideways steps', () => {
  expect(walk(FROM, 0.2, 1, { z: 3 })).toEqual({ ...FROM, x: 0.2, z: 3 });
});

test('a pull that is almost straight keeps the chosen point', () => {
  for (const px of [-20, 0, 20]) expect(steer(0.4, px, 400)).toBe(0.4);
});

test('pulling to one side sends the coin to the other, more the further it goes', () => {
  expect(steer(0.4, 100, 400)).toBeCloseTo(0);
  expect(steer(0.4, -100, 400)).toBeCloseTo(0.8);
  expect(steer(0, 400, 400)).toBeLessThan(steer(0, 200, 400));
});

test('steering stays on the wall of the yard', () => {
  expect(steer(MARK.x, -400, 400)).toBe(MARK.x);
  expect(steer(-MARK.x, 400, 400)).toBe(-MARK.x);
});
