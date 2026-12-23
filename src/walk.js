import { MARK, SIDE, clamp } from './shot.js';

export function walk(from, dx, dz, spot) {
  return { ...from, x: clamp(from.x + dx, -SIDE, SIDE), z: spot?.z ?? clamp(from.z + dz, 1.5, 3.9) };
}

// The feet stay put: like a slingshot, pulling to one side aims to the other. A slightly crooked pull is straight.
export function steer(x, pull, width) {
  const side = pull / width;
  return clamp(x - 2 * Math.sign(side) * Math.max(0, Math.abs(side) - 0.05), -MARK.x, MARK.x);
}
