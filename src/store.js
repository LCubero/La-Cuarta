const key = 'la-cuarta';

function settings(value) {
  return {
    mode: value?.mode === 'duel' ? 'duel' : 'practice',
    control: value?.control === 'flick' ? 'flick' : 'aim',
    sound: value?.sound === true,
    best: Number.isSafeInteger(value?.best) && value.best >= 0 ? value.best : 0,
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
