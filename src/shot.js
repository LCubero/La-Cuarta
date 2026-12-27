import { t } from './i18n.js';
// Pure shot maths and rules. SI units: wall face at z = 0, floor at y = 0.
export const G = 9.81;
export const COIN = { radius: 0.01375, half: 0.001, density: 7800 };
export const CUARTA = 0.2;
export const FROM = { x: 0, y: 1, z: 2.5 };
export const MARK = { x: 1.95, minY: 0.03, maxY: 2.4 }; // the wall between the yard lines
export const SIDE = 1.9; // how far the thrower can move to each side: the yard ends at 2 m
const SPEED = { min: 3.5, max: 9 }; // along the floor, m/s
export const TILT = 0; // default coin tilt, radians: flat

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const speedOf = (power) => SPEED.min + clamp(power, 0, 1) * (SPEED.max - SPEED.min);

/** The coin flies from the hand to the chosen wall point; power only changes how hard it arrives. */
export function aimedVelocity(mark, power, from = FROM) {
  const depth = from.z - COIN.radius;
  const t = Math.hypot(mark.x - from.x, depth) / speedOf(power);
  return { x: (mark.x - from.x) / t, y: (mark.y - from.y) / t + 0.5 * G * t, z: -depth / t };
}

/**
 * A wall point from which pulling alone can win. Sideways: in and out at the same angle.
 * Height: measured with the real physics; a coin close to the wall needs a low hit.
 */
export const autoMark = (from, target) => ({
  x: clamp(from.x + ((target.x - from.x) * from.z) / (from.z + target.z), -MARK.x, MARK.x),
  y: Math.min(0.6, 0.15 + 0.85 * target.z),
});

export const arcPoint = (vel, t, from = FROM) => ({
  x: from.x + vel.x * t,
  y: from.y + vel.y * t - 0.5 * G * t * t,
  z: from.z + vel.z * t,
});

/** Side of the thrower, in metres, from the finger position across the play area (0 to 1). */
export const sideAt = (fraction) => SIDE * clamp((fraction - 0.5) * 2.2, -1, 1);

/**
 * Zoom by a factor around a screen point (0 to 1), which stays under the finger.
 * x and y are the top-left corner of the visible part, as fractions of the full view.
 */
export function zoomAt(view, factor, ax, ay) {
  const zoom = clamp(view.zoom * factor, 0.6, 5);
  const spare = 1 - 1 / zoom;
  const slide = (start, a) => (zoom < 1 ? spare / 2 : clamp(start + a / view.zoom - a / zoom, 0, spare));
  return { ...view, zoom, x: slide(view.x, ax), y: slide(view.y, ay) };
}

/** Move the view sideways by a fraction of its full width: first inside a close view, then beyond it. */
export function panBy(view, dx) {
  const spare = 1 - 1 / view.zoom;
  const target = view.x + view.pan + dx;
  const x = view.zoom < 1 ? spare / 2 : clamp(target, 0, spare);
  return { ...view, x, pan: clamp(target - x, -0.8, 0.8) };
}

/** One step (0 to 1) back to the centred view. A deliberate close or wide view keeps its zoom. */
export function settle(view, k) {
  const near = view.zoom > 1 && view.zoom < 1.15; // two fingers never move without a little zoom
  if (!view.pan && !near) return view;
  const ease = (v, to = 0) => (Math.abs(v - to) * (1 - k) < 0.002 ? to : v + (to - v) * k);
  const next = { ...view, pan: ease(view.pan) };
  return near ? { ...next, zoom: ease(view.zoom, 1), x: ease(view.x), y: ease(view.y) } : next;
}

/** Pull length as a fraction of the play area height. Short or upward pulls cancel. */
export const pullPower = (pull) => (pull < 0.04 ? 0 : clamp((pull - 0.04) / 0.21, 0.01, 1));

/**
 * Hand speed over the last 80 ms or more, in play-area heights per second. The start sample may be
 * older than the window, so slow screens with few samples still read the swipe.
 * Returns null when it is not an upward throw.
 */
export function swipePower(trail, height) {
  const end = trail.at(-1);
  const start = trail.findLast((s) => end.t - s.t >= 80) ?? trail[0];
  const dt = (end.t - start.t) / 1000;
  if (dt <= 0) return null;
  const vy = (start.y - end.y) / height / dt;
  if (vy < 0.4) return null;
  return clamp((vy - 0.4) / 7, 0, 1); // a natural flick, near 3 to 4, lands mid-scale
}

/** Strength and wall point of a swipe, both read from where the finger leaves the screen. */
export function swipeThrow(trail, height, wallAt) {
  const power = swipePower(trail, height);
  return power === null ? null : { power, mark: wallAt(trail.at(-1)) };
}

/** docs/reglas.md: the wall comes first, a touch beats measuring, exactly 20 cm wins. */
export function judge(s) {
  if (!s.wall || s.invalid) return 'repeat';
  if (s.touch) return 'touch';
  if (s.left) return 'left';
  if (!s.stopped) return 'timeout';
  return s.gap <= CUARTA + 1e-9 ? 'cuarta' : 'miss';
}

/** House rule: what makes a shot harder, worth 1 point each. Distances in metres. */
export function bonuses(from, rival) {
  const list = [];
  if (from.z >= 3 - 1e-9) list.push(t('distancia'));
  if (Math.abs(from.x) >= 0.5 - 1e-9) list.push(t('costado'));
  if (rival.z >= 0.8 - 1e-9) list.push(t('moneda lejos'));
  return list;
}

/** Only a winning shot scores. Points have no value outside the game. */
export function points(kind, extra) {
  const base = { cuarta: 1, touch: 2 }[kind] ?? 0;
  return base && base + extra.length;
}

const FOCUS_S = 2.4; // one full opening and closing

/** Concentration ring: 1 fully open, 0 closed. Seconds since the pull began. */
export const focusOpen = (seconds) => (1 + Math.cos((2 * Math.PI * seconds) / FOCUS_S)) / 2;

/**
 * How the coin leaves the hand. Closed: flat and without spin, so it comes back straight.
 * Open: a trembling hand adds tilt and spin. The bounce itself is never altered.
 */
export function launch(open, random, tilt = TILT) {
  const shake = open <= 0.12 ? 0 : open;
  const tremble = (max) => (shake ? (random() * 2 - 1) * max * shake : 0);
  return {
    steady: !shake,
    tilt: tilt + tremble(1.05),
    spin: { x: tremble(30), y: tremble(30), z: tremble(30) },
  };
}
