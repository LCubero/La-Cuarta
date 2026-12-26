import { expect, test } from 'vitest';
import { flight } from './preview.js';

test('the preview throws to the wall, comes back and rests on the floor', () => {
  expect(flight(0).z).toBeGreaterThan(2);
  expect(flight(0.46)).toEqual({ x: 0.25, y: 0.45, z: 0 });
  expect(flight(0.4599).y).toBeCloseTo(0.45, 2);
  expect(flight(5)).toMatchObject({ y: 0, z: 0.55 });
  for (let t = 0; t < 2; t += 0.01) expect(flight(t).y).toBeGreaterThanOrEqual(0);
});
