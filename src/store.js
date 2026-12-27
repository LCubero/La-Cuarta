import { readMurals } from './murals.js';
import { LEVELS } from './levels.js';
import { AWARDS } from './awards.js';
import { RIVALS } from './rival.js';
import { available, catalogue, unlocked } from './collection.js';
import { FRESH, saveOrder } from './shop.js';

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
  const wins = Math.min(throws, count(value?.counts?.wins));
  const touches = Math.min(wins, count(value?.counts?.touches));
  const duels = count(value?.counts?.duels);
  const owned = saveOrder.filter(i => Array.isArray(value?.owned) && value.owned.includes(i.id));
  const records = {
    owned: owned.map(i => i.id),
    seen: FRESH.filter(id => Array.isArray(value?.seen) && value.seen.includes(id)),
    progress,
    awards: AWARDS.map(a => a.id).filter(id => awards.includes(id)),
    streak: count(value?.streak),
    daily: days(value?.daily),
  };
  const selection = type => catalogue(type).find(i => i.id === value?.[type] && available(i, records))?.id ?? null;
  return {
    ...records,
    trail: selection('trail'),
    footprint: selection('footprint'),
    // Nicknames live in Ranking, independently of the saved wall.
    murals: readMurals(value, catalogue('graffiti').filter(i => i.id === 'apodo' || available(i, records))),
    coin: unlocked(records).includes(value?.coin) ? value.coin : 'cuarta',
    tutorial: value?.tutorial === true || wins > 0, // who has won already knows how
    counts: { throws, wins, touches, duels },
    rival: RIVALS.some(r => r.id === value?.rival) ? value.rival : null,
    mode: value?.mode === 'duel' ? 'duel' : 'practice',
    control: value?.control === 'flick' ? 'flick' : 'aim',
    sound: value?.sound === true,
    vibrate: value?.vibrate !== false,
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

function later(a, b) {
  const best = Math.max(a.best ?? 0, b.best ?? 0);
  if (a.last === b.last) return { ...a, stars: Math.max(a.stars, b.stars), streak: Math.max(a.streak, b.streak), best };
  return { ...((a.last ?? '') > (b.last ?? '') ? a : b), best };
}

/** What was won only grows: another open tab may have saved more than this one knows. */
function gather(value, saved) {
  const progress = { ...saved.progress };
  for (const [id, stars] of Object.entries(value.progress ?? {})) progress[id] = Math.max(stars, progress[id] ?? 0);
  Object.assign(value, {
    progress,
    owned: [...new Set([...(value.owned ?? []), ...saved.owned])],
    awards: [...new Set([...(value.awards ?? []), ...saved.awards])],
    seen: [...new Set([...(value.seen ?? []), ...saved.seen])],
    counts: Object.fromEntries(Object.entries(saved.counts).map(([id, n]) => [id, Math.max(value.counts?.[id] ?? 0, n)])),
    best: Math.max(value.best ?? 0, saved.best),
    streak: Math.max(value.streak ?? 0, saved.streak),
    daily: later(value.daily ?? saved.daily, saved.daily),
    tutorial: value.tutorial || saved.tutorial,
  });
}

export function save(value, storage) {
  try {
    if ((storage ?? localStorage).getItem) gather(value, load(storage));
    (storage ?? localStorage).setItem(key, JSON.stringify(settings(value)));
    return true;
  } catch {
    return false; // Storage may be disabled or full. Keep playing in memory.
  }
}

export function winnings({ progress, owned, seen, awards, counts, best, streak, daily, tutorial }) {
  return { progress, owned, seen, awards, counts, best, streak, daily, tutorial };
}

export function join(remote, storage) {
  const local = load(storage);
  try {
    gather(local, settings(winnings(remote)));
    return save(local, storage);
  } catch { return false; }
}
