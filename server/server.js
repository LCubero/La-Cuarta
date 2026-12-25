import http from 'node:http';
import { isIP } from 'node:net';
import { DatabaseSync } from 'node:sqlite';
import { Invalid, ranking } from './ranking.js';

async function json(req) {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') throw 415;
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > 1024) throw 413;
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
  return match[1];
}

async function route(game, req) {
  if (!URL.canParse(req.url, 'http://localhost')) throw 400;
  const { pathname, searchParams } = new URL(req.url, 'http://localhost');
  const action = `${req.method} ${pathname}`;
  const auth = req.headers.authorization;
  if (action === 'GET /api/ranking') {
    return game.board(searchParams.get('period'), auth === undefined ? null : identity(game, auth));
  }
  if (action === 'POST /api/player') return game.create((await json(req)).name);
  if (!['DELETE /api/player', 'PATCH /api/player', 'POST /api/run', 'POST /api/score'].includes(action)) throw 404;
  const hasBody = req.headers['transfer-encoding'] || Number(req.headers['content-length']) > 0;
  const body = hasBody ? await json(req) : {};
  const id = identity(game, auth);
  if (action === 'POST /api/run') return game.open(id);
  if (action === 'POST /api/score') return game.score(id, body.run, body.wins);
  if (action === 'DELETE /api/player') game.remove(id);
  else game.rename(id, body.name);
  return { ok: true };
}

export function createServer(game, { trustProxy = false, limit = 120 } = {}) {
  const counts = new Map();
  let reset = Date.now() + 60000;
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
      const address = forwarded && isIP(forwarded) ? forwarded : req.socket.remoteAddress;
      const count = counts.get(address) || 0;
      if (count >= limit || (!count && counts.size >= 10000)) throw 429;
      counts.set(address, count + 1);
      res.end(JSON.stringify(await route(game, req)));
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

if (import.meta.main) {
  const { HOST = '127.0.0.1', PORT = '3000', DB_PATH = 'ranking.sqlite', TRUST_PROXY } = process.env;
  const db = new DatabaseSync(DB_PATH);
  const server = createServer(ranking(db), { trustProxy: TRUST_PROXY === '1' });
  server.listen(Number(PORT), HOST);
  const stop = () => server.close(() => db.close());
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
}
