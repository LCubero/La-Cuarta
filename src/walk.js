import { SIDE, clamp } from './shot.js';

export function walk(from, dx, dz, spot) {
  return { ...from, x: clamp(from.x + dx, -SIDE, SIDE), z: spot?.z ?? clamp(from.z + dz, 1.5, 3.9) };
}

// Same slope as sideAt, but clamp only after adding the starting position.
export function pullSide(side, start, current, width) {
  return clamp(side + SIDE * 2.2 * (current - start) / width, -SIDE, SIDE);
}
