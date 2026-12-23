import { LEVELS } from './levels.js';
import { AWARDS } from './awards.js';
import { RIVALS } from './rival.js';
import { unlocked } from './collection.js';

const count = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
const key = 'la-cuarta';

function days(value) {
  const { last, stars } = value ?? {};
  const real = typeof last === 'string' && /^\d{4}-\d\d-\d\d$/.test(last) && !Number.isNaN(Date.parse(last)) && new Date(last + 'T00:00:00Z').toISOString().startsWith(last);
  const streak = count(value?.streak);
  if (!real || ![1, 2, 3].includes(stars) || !streak) return { last: null, stars: 0, streak: 0, best: count(value?.best) };
  return { last, stars, streak, best: Math.max(streak, count(value.best)) };
}

function settings(value) {
  const progress = {};
  for (const { id } of LEVELS) {
    const stars = value?.progress?.[id];
    if ([1, 2, 3].includes(stars)) progress[id] = stars;
  }
  const awards = Array.isArray(value?.awards) ? value.awards : [];
  const throws = count(value?.counts?.throws);
  const records = {
    progress,
    awards: AWARDS.map(a => a.id).filter(id => awards.includes(id)),
    streak: count(value?.streak),
    daily: days(value?.daily),
  };
  return {
    ...records,
    coin: unlocked(records).includes(value?.coin) ? value.coin : 'cuarta',
    tutorial: value?.tutorial === true,
    counts: { throws, wins: Math.min(throws, count(value?.counts?.wins)) },
    rival: RIVALS.some(r => r.id === value?.rival) ? value.rival : null,
    mode: value?.mode === 'duel' ? 'duel' : 'practice',
    control: value?.control === 'flick' ? 'flick' : 'aim',
    sound: value?.sound === true,
    best: count(value?.best),
  };
}

export function load(storage) {
  try {
    return settings(JSON.parse((storage ?? localStorage).getItem(key)));
  } catch {
    return settings();
  }
}

export function save(value, storage) {
  try {
    (storage ?? localStorage).setItem(key, JSON.stringify(settings(value)));
  } catch {
    // Storage may be disabled or full. Keep playing in memory.
  }
}
