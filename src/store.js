import { LEVELS } from './levels.js';
import { AWARDS } from './awards.js';
import { RIVALS } from './rival.js';

const count = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
const key = 'la-cuarta';

function settings(value) {
  const progress = {};
  for (const { id } of LEVELS) {
    const stars = value?.progress?.[id];
    if ([1, 2, 3].includes(stars)) progress[id] = stars;
  }
  const awards = Array.isArray(value?.awards) ? value.awards : [];
  const throws = count(value?.counts?.throws);
  return {
    progress,
    awards: AWARDS.map(a => a.id).filter(id => awards.includes(id)),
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
