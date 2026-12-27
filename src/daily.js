import { t } from './i18n.js';
// One challenge a day, the same for everyone on the same date.
import { placed, starLimits } from './levels.js';
import { YARDS } from './yards.js';

const two = (n) => String(n).padStart(2, '0');
export const today = (date = new Date()) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
const DAY = 86400000;
export const dayNumber = (day) => Math.round(Date.parse(day + 'T00:00:00Z') / DAY);

function seeded(text) {
  let a = 2166136261;
  for (const c of text) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function dailyLevel(day) {
  const n = dayNumber(day);
  const random = seeded(day);
  const between = (a, b) => a + (b - a) * random();
  const yards = Object.keys(YARDS);
  const yard = yards[((n % 4) + 4) % 4];
  const count = 1 + (((n % 3) + 3) % 3);
  const side = random() < 0.5 ? -1 : 1;
  const base = { id: 'dia-' + day, yard, name: t('Reto del día'), need: 'cuarta', place: null, obstacles: [] };
  let coins;
  let throws;
  if (count === 1) {
    const x = side * between(0, 0.9);
    const touch = random() < 0.35;
    coins = [{ x, z: touch ? between(0.2, 0.4) : between(0.45, 0.85) }];
    throws = touch ? 11 : 6;
    if (touch) Object.assign(base, { need: 'touch', hint: t('Hoy tienes que tocarla.') });
    else if (random() < 0.5) Object.assign(base, { place: { x, z: 3.2 }, hint: t('Hoy se tira desde lejos.') });
    else {
      const crate = (dx) => ({ kind: 'cajon', x: x + dx, z: 0.5, w: 0.4, h: 0.42, d: 0.36 });
      Object.assign(base, { obstacles: [crate(-0.48), crate(0.48)], hint: t('Pasa entre los cajones.') });
    }
  } else if (count === 2) {
    const blocked = random() < 0.6;
    coins = [side, -side].map((s) => ({ x: s * between(0.8, 1.1), z: between(0.3, 0.58) }));
    throws = 9;
    if (blocked) base.obstacles = [{ kind: 'banco', x: 0, z: 0.45, w: 1, h: 0.45, d: 0.32 }];
    base.hint = blocked ? t('Una a cada lado del banco.') : t('Una a cada lado.');
  } else {
    coins = [-0.7, 0, 0.7].map((x) => ({ x: side * (x + between(-0.15, 0.15)), z: between(0.22, 0.5) }));
    throws = 12;
    base.hint = t('Tres monedas, una por una.');
  }
  return { ...base, ...placed(coins, base.place), throws, stars: starLimits(coins.length, throws) };
}

/** Keeps the best stars of the day. A missed day starts the count again; the longest run is kept. */
export function finishDaily(daily, day, stars) {
  if (!stars || (daily.last && dayNumber(day) < dayNumber(daily.last))) return daily;
  if (daily.last === day) return { ...daily, stars: Math.max(daily.stars, stars) };
  const follows = daily.last && dayNumber(day) - dayNumber(daily.last) === 1;
  const streak = follows ? daily.streak + 1 : 1;
  return { last: day, stars, streak, best: Math.max(daily.best ?? 0, streak) };
}
