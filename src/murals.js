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
  return place(({ olas: -0.48, sierra: 1.4, brote: -1.4, alas: 0.48 })[id] ?? 0, 1.12, 0.85);
}

// The first slot retains the legacy key, even when other copies exist.
function slots(id) {
  return [id, ...[2, 3, 4, 5].map(n => id + ':' + n)];
}

export function copies(wall, id) {
  return slots(id).filter(key => wall[key]);
}

export function canAdd(wall, id) {
  return Object.keys(wall).length < 12 && copies(wall, id).length < 5;
}

export function addCopy(wall, id) {
  if (!canAdd(wall, id)) return;
  const key = slots(id).find(k => !wall[k]);
  const positions = [initial(id)];
  for (const y of [1.65, 0.65]) {
    for (const x of [-1.4, -0.45, 0.45, 1.4]) positions.push(place(x, y, 0.85));
  }
  const room = p => Math.min(...Object.values(wall).map(q => Math.hypot(p.x - q.x, p.y - q.y) - q.size / 2));
  wall[key] = positions.find(p => room(p) >= 0.425) ?? positions.sort((a, b) => room(b) - room(a))[0];
  return key;
}

/** A nickname as painted: one line, or two when it would be too small. */
export function nameLines(name) {
  const text = name.toUpperCase();
  if (text.length <= 8) return [text];
  const middle = text.length / 2;
  const gaps = [...text.matchAll(/[ _-]/g)].map(m => m.index).sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle));
  if (gaps.length) return [text.slice(0, gaps[0]), text.slice(gaps[0] + 1)];
  return text.length <= 10 ? [text] : [text.slice(0, Math.ceil(middle)), text.slice(Math.ceil(middle))];
}

export function readMurals(value, owned) {
  value ??= {};
  const result = {};
  for (const { id, type } of owned) {
    if (type !== 'graffiti') continue;
    if (value.murals === undefined && value.graffiti === id) result[id] = initial(id);
    for (const key of slots(id)) {
      if (Object.keys(result).length >= 12) return result;
      const { x, y, size } = value.murals?.[key] ?? {};
      if (!sizes.includes(size) || !Number.isFinite(x) || !Number.isFinite(y)) continue;
      const bounded = place(x, y, size);
      if (bounded.x === x && bounded.y === y) result[key] = bounded;
    }
  }
  return result;
}
