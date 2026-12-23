// Win coins one after another, each a little harder. Three misses end the run.
import { judge } from './shot.js';

const LIVES = 3;
export const BONUS = 5; // every so many coins give a life back and one use of Pasos

export const startStreak = () => ({ lives: LIVES, wins: 0, over: false, steps: 0, walking: false });

export function playStreak(s, shot) {
  const kind = judge(shot);
  if (s.over || kind === 'repeat' || kind === 'timeout') return s;
  if (kind === 'touch' || kind === 'cuarta') {
    const wins = s.wins + 1;
    const extra = Number(wins % BONUS === 0);
    return { ...s, wins, lives: Math.min(LIVES, s.lives + extra), steps: s.steps + extra, walking: false };
  }
  const lives = s.lives - 1;
  return { ...s, lives, over: lives === 0, walking: false };
}

/** Spends one use of Pasos: the feet are free until the next throw that counts. */
export const takeSteps = (s) => (s.steps && !s.walking && !s.over ? { ...s, steps: s.steps - 1, walking: true } : s);

const crate = (x, z) => ({ kind: 'cajon', x, z, w: 0.4, h: 0.42, d: 0.36 });
const bench = { kind: 'banco', x: 0, z: 0.45, w: 1, h: 0.45, d: 0.32 };

/** Where the next coin waits. Every coin can be won from the fixed place, with or without walking. */
export function streakTurn(n, random) {
  const z = Math.min(0.95, 0.12 + 0.024 * n + 0.05 * random());
  // From the second coin on it waits to one side.
  const reach = Math.min(1.1, 0.12 + 0.1 * n);
  const side = random() < 0.5 ? -1 : 1;
  let x = n ? side * reach * (0.5 + 0.5 * random()) : 0;
  const yards = n < 3 ? ['barrio'] : n < 6 ? ['barrio', 'pulperia', 'estacion'] : ['barrio', 'pulperia', 'estacion', 'escuela'];
  const yard = yards[Math.floor(random() * yards.length)];
  let obstacles = [];
  const luck = random();
  if (n >= 6 && luck < 0.25) {
    x = (x < 0 ? -1 : 1) * (0.8 + 0.3 * random());
    obstacles = [bench];
  } else if (n >= 8 && luck < 0.45) obstacles = [crate(x - 0.48, 0.5), crate(x + 0.48, 0.5)];
  return { yard, coin: { x, z }, obstacles, place: null };
}
