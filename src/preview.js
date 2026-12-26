// A short throw on a small canvas, so a trail is seen in motion before choosing it.
import { mint, motes, trailStamp, trailWidth } from './textures.js';

const EYE = { y: 1.5, z: 3.9 }, TILT = Math.atan2(EYE.y - 0.35, EYE.z - 0.5);
const REACH = 2.2, HIT = 0.46, BACK = 0.5, LOOP = 1.3, LIFE = 0.36;

/** Where the coin is, in metres: up to the wall and back to the floor. */
export function flight(t) {
  if (t < HIT) {
    const k = t / HIT;
    return { x: 0.75 * k - 0.5, y: 0.1 + 2.3 * k - 1.95 * k * k, z: REACH * (1 - k) };
  }
  const k = Math.min(1, (t - HIT) / BACK);
  return { x: 0.25 + 0.2 * k, y: 0.45 * (1 - k * k), z: 0.55 * k };
}

export function playTrail(canvas, id, coin, still) {
  const g = canvas.getContext('2d'), { width, height } = canvas;
  const focal = height * 1.6, sin = Math.sin(TILT), cos = Math.cos(TILT);
  const see = ({ x = 0, y, z }) => {
    const up = y - EYE.y, ahead = EYE.z - z, depth = ahead * cos - up * sin;
    return { x: width / 2 + focal * x / depth, y: height * 0.5 - focal * (up * cos + ahead * sin) / depth, unit: depth / focal };
  };
  const layer = (size, draw) => {
    const c = document.createElement('canvas');
    [c.width, c.height] = size;
    draw(c.getContext('2d'));
    return c;
  };
  const yard = layer([width, height], b => {
    const shape = (color, ...corners) => {
      b.fillStyle = b.strokeStyle = color;
      b.beginPath();
      for (const [x, y, z] of corners) { const p = see({ x, y, z }); b.lineTo(p.x, p.y); }
      b.closePath();
      return b;
    };
    b.fillStyle = '#e6c096';
    b.fillRect(0, 0, width, height);
    shape('#b9cdbf', [-5, 4, 0], [5, 4, 0], [5, 0, 0], [-5, 0, 0]).fill();
    shape('#2f6fa8', [-5, 0.32, 0], [5, 0.32, 0], [5, 0, 0], [-5, 0, 0]).fill();
    b.lineWidth = 1.5;
    for (let i = -4; i < 5; i++) shape('#c79d70', [i * 0.6 + 0.3, 0, 0], [i * 0.6 + 0.3, 0, 3.4]).stroke();
    for (let i = 1; i < 6; i++) shape('#c79d70', [-5, 0, i * 0.6], [5, 0, i * 0.6]).stroke();
  });
  const stamp = layer([64, 64], b => trailStamp(b, id));
  const face = layer([128, 128], b => { b.scale(0.25, 0.25); mint(b, coin); });
  const px = height / 240; // sizes below are those of the game, in screen pixels

  function draw(t) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.drawImage(yard, 0, 0);
    let last = see(flight(t)), from = flight(t), gone = 0, mark = 0;
    for (let age = 0.003; age < Math.min(LIFE, t); age += 0.003) {
      const at = flight(t - age), p = see(at), left = 1 - age / LIFE;
      gone += Math.hypot(at.x - from.x, at.y - from.y, at.z - from.z);
      if (motes[id]) {
        const size = Math.max(0.0165 / p.unit, 15 * px) * (0.6 + left * 0.4);
        if (gone - mark > size * p.unit * 2.1) {
          mark = gone;
          g.globalAlpha = 0.95 * Math.sqrt(left);
          g.drawImage(stamp, p.x - size, p.y - size, size * 2, size * 2);
        }
      } else {
        const length = Math.hypot(p.x - last.x, p.y - last.y);
        const half = Math.max(0.0165 / p.unit, 9 * px) * trailWidth(id, gone, left) * (0.25 + 0.75 * left);
        g.globalAlpha = 0.8 * left;
        g.setTransform(new DOMMatrix().translate(last.x, last.y).rotate(Math.atan2(p.y - last.y, p.x - last.x) * 180 / Math.PI));
        g.drawImage(stamp, 30, 0, 2, 64, 0, -half, length + 0.6, half * 2);
        g.setTransform(1, 0, 0, 1, 0, 0);
      }
      last = p;
      from = at;
    }
    const p = see(flight(t)), r = Math.max(0.0165 / p.unit, 11 * px);
    g.globalAlpha = 1;
    g.drawImage(face, p.x - r, p.y - r * 0.8, r * 2, r * 1.6);
  }
  if (still) return draw(HIT * 0.85);
  const start = performance.now();
  const frame = now => {
    if (!canvas.isConnected) return; // another design took its place, or the page closed
    draw((now - start) / 1000 * 0.6 % LOOP);
    requestAnimationFrame(frame);
  };
  draw(0);
  requestAnimationFrame(frame);
}
