import { MARK } from './shot.js';

export const sizes = [0.6, 0.85, 1.2];

export function place(x, y, size) {
  const r = size / 2;
  return {
    x: Math.max(-MARK.x + r, Math.min(MARK.x - r, x)),
    y: Math.max(r, Math.min(MARK.maxY - r, y)),
    size,
  };
}

export function initial(id) {
  return place(({ olas: -0.48, sierra: 1.4, brote: -1.4, alas: 0.48 })[id], 1.12, 0.85);
}

export function readMurals(value, owned) {
  const result = {};
  for (const { id, type } of owned) {
    if (type !== 'graffiti') continue;
    if (value.murals === undefined && value.graffiti === id) result[id] = initial(id);
    const { x, y, size } = value.murals?.[id] ?? {};
    if (!sizes.includes(size) || !Number.isFinite(x) || !Number.isFinite(y)) continue;
    const bounded = place(x, y, size);
    if (bounded.x === x && bounded.y === y) result[id] = bounded;
  }
  return result;
}
