export const rankingKey = 'la-cuarta-ranking';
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
        if (response.status === 401 && player && read()?.id === player.id) store().removeItem(rankingKey);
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
      if (read()?.id !== player?.id) return offline;
      if (player ? result.ok !== true : !text(result.id) || !text(result.key)) return offline;
      if (!name) store().removeItem(rankingKey);
      else {
        const { id, key } = player ?? result;
        store().setItem(rankingKey, JSON.stringify({ id, key, name }));
      }
      return { ok: true };
    } catch { return offline; }
  }

  async function list(period, player = read()) {
    const result = await request('ranking?period=' + (period === 'all' ? 'all' : 'week'), 'GET', player);
    if (result.error) return result;
    return Array.isArray(result.top) && result.top.every(row) && (result.me === null || row(result.me)) ? result : offline;
  }

  function start() {
    const player = read();
    if (!player) return null;
    const opening = request('run', 'POST', player);
    return async wins => {
      const { run } = await opening;
      if (!text(run) || read()?.id !== player.id) return null;
      if (!wins) return (await list('week', player)).me ?? null;
      const { week } = await request('score', 'POST', player, { run, wins });
      return row(week) ? week : null;
    };
  }
  function save(name) {
    if (typeof name !== 'string' || !name.trim()) return { error: 400 };
    return update(name.normalize('NFC').trim().replace(/ +/g, ' '));
  }
  return { name: () => read()?.name, save, remove: () => update(), list, start };
}

export const ranking = createRanking();
