import { expect, test } from 'vitest';
import { ball, obstacleAt } from './obstacles.js';

test('the ball repeats its full sweep around its starting point', () => {
  const o = ball(-0.2, 1);
  const { x, period } = o.move;
  for (let i = 0; i <= 100; i++) {
    const t = period * i / 100;
    const p = obstacleAt(o, t);
    expect(p.x).toBeCloseTo(o.x + x * Math.sin(2 * Math.PI * i / 100));
    expect(obstacleAt(o, t + period).x).toBeCloseTo(p.x);
    expect(p.z).toBe(o.z);
  }
});
