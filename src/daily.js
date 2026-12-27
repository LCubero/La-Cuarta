// One challenge a day, the same for everyone on the same date.
import { DAILIES } from './daily-levels.js';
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

function shuffle(items, random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

const round = n => shuffle(Object.keys(YARDS), seeded('round:' + n));

export function dailyLevel(day) {
  const n = dayNumber(day);
  const cycle = Math.floor(n / DAILIES.length);
  const size = Object.keys(YARDS).length;
  const number = Math.floor(n / size);
  const yards = round(number);
  // Swapping only the first two leaves the last yard knowable without recursion.
  if (yards[0] === round(number - 1).at(-1)) [yards[0], yards[1]] = [yards[1], yards[0]];
  const yard = yards[n - number * size];
  const deck = shuffle(DAILIES.filter(l => l.yard === yard), seeded(yard + ':' + cycle));
  const index = Math.floor((n - cycle * DAILIES.length) / size);
  return { ...deck[index], id: 'dia-' + day };
}

/** Keeps the best stars of the day. A missed day starts the count again; the longest run is kept. */
export function finishDaily(daily, day, stars) {
  if (!stars || (daily.last && dayNumber(day) < dayNumber(daily.last))) return daily;
  if (daily.last === day) return { ...daily, stars: Math.max(daily.stars, stars) };
  const follows = daily.last && dayNumber(day) - dayNumber(daily.last) === 1;
  const streak = follows ? daily.streak + 1 : 1;
  return { last: day, stars, streak, best: Math.max(daily.best ?? 0, streak) };
}
