export const rankingKey = 'la-cuarta-ranking';
const pendingKey = rankingKey + '-pending';
const temporary = error => error === 'offline' || error === 429 || error >= 500;
const offline = { error: 'offline' };
const text = value => typeof value === 'string' && value.length > 0;
const row = value => text(value?.name) && Number.isInteger(value.place) && Number.isInteger(value.wins);

export function createRanking(fetcher = (...args) => fetch(...args), storage) {
  const store = () => storage ?? localStorage;
  function read() {
    try {
      const p = JSON.parse(store().getItem(rankingKey));
      if (text(p?.id) && text(p.key) && text(p.name)) return p;
    } catch { /* Storage can be unavailable even on read. */ }
    return null;
  }

  function current(player) {
    const now = read();
    return now?.id === player?.id && now?.key === player?.key;
  }

  function clear() {
    store().removeItem(rankingKey);
    store().removeItem(pendingKey);
  }

  // The server drops the old identity before its answer arrives: its rejections say nothing until then.
  let joining = false;
  async function request(path, method, player, body) {
    try {
      const headers = {};
      if (player) headers.Authorization = `Bearer ${player.id}:${player.key}`;
      if (body) headers['Content-Type'] = 'application/json';
      const response = await fetcher('/api/' + path, {
        method, headers, body: JSON.stringify(body), redirect: 'error', mode: 'same-origin',
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) {
        if (response.status === 401 && player && current(player) && (!joining || path === 'join')) clear();
        return { error: response.status };
      }
      return await response.json() ?? offline;
    } catch { return offline; }
  }

  async function update(name) {
    const player = read();
    if (!player && !name) return offline;
    try {
      // Don't create a profile if this browser can't keep its only key.
      if (!player) {
        if (store().getItem(rankingKey) == null) store().setItem(rankingKey, 'null');
      }
      const result = await request('player', !name ? 'DELETE' : player ? 'PATCH' : 'POST', player, name ? { name } : undefined);
      if (result.error) return result;
      if (!current(player)) return offline;
      if (player ? result.ok !== true : !text(result.id) || !text(result.key)) return offline;
      if (!name) clear();
      else {
        const { id, key } = player ?? result;
        store().setItem(rankingKey, JSON.stringify({ id, key, name, sync: read()?.sync }));
      }
      return { ok: true };
    } catch { return offline; }
  }

  async function connect(path, body) {
    const player = read();
    if (!player && path !== 'join') return offline;
    try {
      if (!player) store().setItem(rankingKey, 'null');
      if (player && path === 'join' && pending()) {
        await retry(player);
        if (!current(player) || pending()) return offline;
      }
      joining = path === 'join';
      const result = await request(path, 'POST', player, body);
      if (result.error) return result;
      if (!current(player)) return offline;
      if (path === 'link') {
        if (!text(result.code)) return offline;
        store().setItem(rankingKey, JSON.stringify({ ...read(), sync: true }));
        return { code: result.code };
      }
      const { id, key, name } = result;
      if (!text(id) || !text(key) || !text(name)) return offline;
      store().setItem(rankingKey, JSON.stringify({ id, key, name, sync: true }));
      store().removeItem(pendingKey);
      return { ok: true };
    } catch { return offline; } finally { joining = false; }
  }

  async function alone() {
    const player = read();
    if (!player) return offline;
    const result = await request('devices', 'DELETE', player);
    return result.error || (current(player) && result.ok === true) ? result : offline;
  }

  let syncing;
  async function sync(mine, take) {
    const player = read();
    if (player?.sync !== true) return;
    if (syncing) {
      if (!current(syncing)) await syncing.done.then(() => sync(mine, take));
      return;
    }
    async function transfer() {
      const { save, inherited = [] } = await request('save', 'GET', player);
      if (!current(player) || save === undefined) return;
      if (save !== null && take(save) === false) return;
      // The server keeps these until they are here: if one doesn't fit, it stays there.
      // Only what they won: the look is the one of the player they joined.
      for (const { save: { coin, trail, footprint, murals, styled, ...won } } of inherited) if (take(won) === false) return;
      const local = mine();
      if (current(player) && (inherited.length || JSON.stringify(local) !== JSON.stringify(save))) {
        await request('save', 'PUT', player, { save: local, joined: inherited.at(-1)?.seq });
      }
    }
    syncing = { ...player, done: transfer().catch(() => {}).finally(() => { syncing = null; }) };
    await syncing.done;
  }

  function pending() {
    try { return JSON.parse(store().getItem(pendingKey)); } catch { return null; }
  }

  let sending = false;
  async function retry(player = read()) {
    const score = pending();
    if (sending || !player || score?.id !== player.id || !text(score.run)) return;
    sending = true;
    try {
      const { run, wins } = score;
      const { error } = await request('score', 'POST', player, { run, wins });
      if (!temporary(error) && pending()?.run === run) store().removeItem(pendingKey);
    } catch { /* Storage unavailable. */ }
    finally { sending = false; }
  }

  async function list(period, player = read()) {
    await retry(player);
    if (!current(player)) return { error: 401 };
    const result = await request('ranking?period=' + (period === 'all' ? 'all' : 'week'), 'GET', player);
    if (result.error) return result;
    if (!current(player)) return offline;
    return Array.isArray(result.top) && result.top.every(row) && (result.me === null || row(result.me)) ? result : offline;
  }

  function start() {
    const player = read();
    if (!player) return null;
    retry(player);
    const opening = request('run', 'POST', player);
    return async wins => {
      const { run } = await opening;
      if (!text(run) || !current(player)) return null;
      if (!wins) return (await list('week', player)).me ?? null;
      const { week, error } = await request('score', 'POST', player, { run, wins });
      if (!current(player)) return null;
      if (temporary(error)) {
        try {
          const old = pending();
          if (old?.id !== player.id || !(old.wins >= wins)) {
            store().setItem(pendingKey, JSON.stringify({ id: player.id, run, wins }));
          }
          return { pending: true };
        } catch { return null; }
      }
      return row(week) ? week : null;
    };
  }
  function save(name) {
    if (typeof name !== 'string' || !name.trim()) return { error: 400 };
    return update(name.normalize('NFC').trim().replace(/ +/g, ' '));
  }
  return {
    name: () => read()?.name, save, remove: () => update(), list, start, retry, sync,
    synced: () => read()?.sync === true,
    link: () => connect('link', {}),
    linked: () => request('link', 'GET', read()),
    join: code => connect('join', { code }),
    alone,
  };
}

export const ranking = createRanking();
