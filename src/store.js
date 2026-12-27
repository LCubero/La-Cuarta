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
  const murals = readMurals(value, catalogue('graffiti').filter(i => i.id === 'apodo' || available(i, records)));
  const coin = unlocked(records).includes(value?.coin) ? value.coin : 'cuarta';
  const selection = type => catalogue(type).find(i => i.id === value?.[type] && available(i, records))?.id ?? null;
  const trail = selection('trail');
  const footprint = selection('footprint');
  const dressed = coin !== 'cuarta' || trail || footprint || Object.keys(murals).length;
  return {
    ...records,
    trail,
    footprint,
    // Nicknames live in Ranking, independently of the saved wall.
    murals,
    coin,
    // When the look was last changed. 0: never. 2: before this was kept. 1: see giveWay.
    styled: count(value?.styled) || (dressed ? 2 : 0),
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

const looks = ({ coin, trail, footprint, murals }) => ({ coin, trail, footprint, murals });

export function save(value, storage, now = Date.now()) {
  try {
    const saved = load(storage);
    if ((storage ?? localStorage).getItem) gather(value, saved);
    const next = settings(value);
    const changed = JSON.stringify(looks(next)) !== JSON.stringify(looks(saved));
    // Always later than the look it replaces, even if the clock of this device runs behind.
    value.styled = next.styled = changed ? Math.max(now, saved.styled + 1) : saved.styled;
    (storage ?? localStorage).setItem(key, JSON.stringify(next));
    return true;
  } catch {
    return false; // Storage may be disabled or full. Keep playing in memory.
  }
}

/** What belongs to the player and goes to the other devices: what was won and the look. The rest is of each device. */
export function winnings({ progress, owned, seen, awards, counts, best, streak, daily, tutorial, styled, ...value }) {
  return { progress, owned, seen, awards, counts, best, streak, daily, tutorial, styled, ...looks(value) };
}

/** A device that connects to a player takes the look of that player: its own stops counting as recent. */
export function giveWay(storage) {
  try {
    const local = load(storage);
    (storage ?? localStorage).setItem(key, JSON.stringify({ ...local, styled: Math.min(local.styled, 1) }));
  } catch { /* Without storage there is nothing to give way with. */ }
}

export function join(remote, storage) {
  const local = load(storage);
  try {
    const other = settings(winnings(remote));
    gather(local, other);
    if (other.styled > local.styled) Object.assign(local, looks(other), { styled: other.styled });
    (storage ?? localStorage).setItem(key, JSON.stringify(settings(local)));
    return true;
  } catch { return false; }
}
