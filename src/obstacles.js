export const brick = (x, z) => ({ kind: 'ladrillo', x, z, w: 0.28, h: 0.1, d: 0.14 });
export const crate = (x, z) => ({ kind: 'cajon', x, z, w: 0.4, h: 0.42, d: 0.36 });
export const bench = (x, z) => ({ kind: 'banco', x, z, w: 1, h: 0.45, d: 0.32 });
export const pot = (x, z) => ({ kind: 'maceta', shape: 'pot', x, z, w: 0.3, h: 0.28, d: 0.3 });
export const bucket = (x, z) => ({ kind: 'balde', shape: 'cylinder', x, z, w: 0.32, h: 0.34, d: 0.32 });
export const cone = (x, z) => ({ kind: 'cono', shape: 'cone', x, z, w: 0.36, h: 0.48, d: 0.36 });
export const ball = (x, z) => ({
  kind: 'bola', shape: 'ball', x, z, w: 0.22, h: 0.22, d: 0.22, move: { x: 0.65, period: 4 },
});
// Tall enough to close the way to the wall while it passes: this one is about choosing the moment.
export const cart = (x, z) => ({ kind: 'carrito', x, z, w: 0.5, h: 0.8, d: 0.3, move: { x: 0.7, period: 5 } });

export function obstacleAt({ x, h, z, move }, time) {
  if (move) x += move.x * Math.sin(2 * Math.PI * time / move.period);
  return { x, y: h / 2, z };
}
