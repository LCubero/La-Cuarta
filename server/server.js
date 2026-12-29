import http from 'node:http';
import { renameSync, rmSync } from 'node:fs';
import { isIP } from 'node:net';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Invalid, ranking } from './ranking.js';

async function json(req, most = 1024) {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') throw 415;
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > most) throw 413;
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw 400;
    return body;
  } catch { throw 400; }
}

function identity(game, header) {
  const match = /^Bearer ([a-f0-9-]{36}):([a-f0-9]{64})$/i.exec(header);
  if (!match || !game.authenticate(match[1], match[2])) throw 401;
  return { id: match[1], key: match[2] };
}

/** One connection owns a whole IPv6 /64: its addresses count as one. */
function network(address) {
  if (isIP(address) !== 6) return address;
  // The same address can be written in many ways: URL leaves one, in hexadecimal and without leading zeros.
  const plain = new URL(`http://[${address.split('%')[0]}]`).hostname.slice(1, -1);
  const [left, right] = plain.split('::').map(side => side.split(':').filter(Boolean));
  const groups = right ? [...left, ...Array(8 - left.length - right.length).fill('0'), ...right] : left;
  // An IPv4 address inside an IPv6 one is still a single visitor.
  if (groups.slice(0, 6).join(':') === '0:0:0:0:0:ffff') {
    return groups.slice(6).flatMap(group => [parseInt(group, 16) >> 8, parseInt(group, 16) & 255]).join('.');
  }
  return groups.slice(0, 4).join(':');
}

async function route(game, req, { pathname, searchParams }, create) {
  const action = `${req.method} ${pathname}`;
  const auth = req.headers.authorization;
  if (action === 'GET /api/ranking') {
    return game.board(searchParams.get('period'), auth === undefined ? null : identity(game, auth).id);
  }
  if (action === 'POST /api/player') return create((await json(req)).name);
  if (action === 'POST /api/join') {
    const { code } = await json(req);
    return game.join(code, auth === undefined ? null : identity(game, auth).id);
  }
  if (!['DELETE /api/player', 'PATCH /api/player', 'POST /api/run', 'POST /api/score', 'POST /api/link', 'GET /api/link',
    'DELETE /api/devices', 'GET /api/save', 'PUT /api/save'].includes(action)) throw 404;
  const hasBody = req.headers['transfer-encoding'] || Number(req.headers['content-length']) > 0;
  const body = hasBody ? await json(req, action === 'PUT /api/save' ? 8192 : 1024) : {};
  const { id, key } = identity(game, auth);
  if (action === 'POST /api/run') return game.open(id);
  if (action === 'POST /api/score') return game.score(id, body.run, body.wins);
  if (action === 'POST /api/link') return game.link(id);
  if (action === 'GET /api/link') return game.linked(id);
  if (action === 'GET /api/save') return game.saved(id);
  if (action === 'PUT /api/save') game.store(id, body.save, body.joined);
  else if (action === 'DELETE /api/devices') game.alone(id, key);
  else if (action === 'DELETE /api/player') game.remove(id);
  else game.rename(id, body.name);
  return { ok: true };
}

export function createServer(game, { trustProxy = false, limit = 120, newcomers = 20 } = {}) {
  const counts = new Map();
  let reset = Date.now() + 60000;
  const created = new Map();
  let renewal = Date.now() + 600000;
  function create(address, name) {
    if (Date.now() >= renewal) {
      created.clear();
      renewal = Date.now() + 600000;
    }
    const count = created.get(address) || 0;
    if (count >= newcomers) throw 429;
    const player = game.create(name);
    created.set(address, count + 1);
    return player;
  }
  const server = http.createServer({ requestTimeout: 15000, headersTimeout: 5000, connectionsCheckingInterval: 1000 }, async (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    try {
      if (Date.now() >= reset) {
        counts.clear();
        reset = Date.now() + 60000;
      }
      const forwarded = trustProxy && req.headers['x-forwarded-for']?.split(',').at(-1).trim();
      const address = network(forwarded && isIP(forwarded) ? forwarded : req.socket.remoteAddress);
      if (!URL.canParse(req.url, 'http://localhost')) throw 400;
      const target = new URL(req.url, 'http://localhost');
      const count = counts.get(address) || 0;
      if (count >= limit || (!count && counts.size >= 10000)) throw 429;
      // A code can be guessed: an attempt costs as much as twelve requests.
      counts.set(address, count + (target.pathname === '/api/join' ? 12 : 1));
      res.end(JSON.stringify(await route(game, req, target, name => create(address, name))));
    } catch (error) {
      const invalid = error instanceof Invalid;
      if (!invalid && typeof error !== 'number') console.error(error);
      res.statusCode = invalid ? 400 : [400, 401, 404, 413, 415, 429].includes(error) ? error : 500;
      if (!req.complete) res.setHeader('Connection', 'close');
      res.end(JSON.stringify({ error: invalid ? error.message : http.STATUS_CODES[res.statusCode] }));
    }
  });
  server.setTimeout(15000);
  return server;
}

/** One copy a day, three in turn. A copy that fails never replaces a good one. */
export function backup(db, dir, now = Date.now()) {
  const file = join(dir, `auto-${Math.floor(now / 86400000) % 3}.sqlite`);
  rmSync(file + '.new', { force: true });
  db.prepare('VACUUM INTO ?').run(file + '.new');
  renameSync(file + '.new', file);
}

if (import.meta.main) {
  const { HOST = '127.0.0.1', PORT = '3000', DB_PATH = 'ranking.sqlite', TRUST_PROXY } = process.env;
  const db = new DatabaseSync(DB_PATH);
  const server = createServer(ranking(db), { trustProxy: TRUST_PROXY === '1' });
  server.listen(Number(PORT), HOST);
  const copy = () => {
    try { backup(db, dirname(DB_PATH)); } catch (error) { console.error(error); }
  };
  copy();
  setInterval(copy, 86400000).unref();
  const stop = () => server.close(() => db.close());
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
}
