import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { cleanName } from './names.js';

const day = 86400000;
const lifetime = 6 * 3600000;
// One win needs aiming, a flight and its result. Even skipping every wait, nobody keeps a pace of one coin a second.
const msPerWin = 1000;
const mostWins = 999;
const hash = key => createHash('sha256').update(key).digest();

function monday(now) {
  const local = new Date(now - day / 4);
  return local.setUTCHours(0, 0, 0, 0) - ((local.getUTCDay() + 6) % 7) * day + day / 4;
}

export class Invalid extends Error {}

function nickname(input) {
  const name = cleanName(input);
  if (!name) throw new Invalid('name');
  return name;
}

export function ranking(db, clock = Date.now) {
  const sql = text => db.prepare(text);
  sql('PRAGMA foreign_keys = ON').run();
  sql('PRAGMA busy_timeout = 3000').run();
  sql(`CREATE TABLE IF NOT EXISTS players (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, digest BLOB NOT NULL
  )`).run();
  sql(`CREATE TABLE IF NOT EXISTS runs (
    run TEXT PRIMARY KEY, player TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    started INTEGER NOT NULL
  )`).run();
  sql(`CREATE TABLE IF NOT EXISTS scores (
    seq INTEGER PRIMARY KEY, player TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    wins INTEGER NOT NULL, finished INTEGER NOT NULL
  )`).run();

  const standings = sql(`
    WITH attempts AS (
      SELECT player, wins, seq,
        row_number() OVER (PARTITION BY player ORDER BY wins DESC, seq) AS attempt
      FROM scores WHERE finished >= ?
    ), places AS (
      SELECT player, wins, row_number() OVER (ORDER BY wins DESC, seq) AS place
      FROM attempts WHERE attempt = 1
    )
    SELECT place, name, wins, player = ? AS mine FROM places JOIN players ON player = id
    WHERE place <= 50 OR player = ? ORDER BY place`);

  function board(period, id = null, now = clock()) {
    if (period !== 'week' && period !== 'all') throw new Invalid('period');
    const top = [];
    let me = null;
    for (const { mine, ...row } of standings.all(period === 'week' ? monday(now) : 0, id, id)) {
      if (mine) me = row;
      if (row.place <= 50) top.push(row);
    }
    return { top, me };
  }

  function score(id, run, wins) {
    if (typeof run !== 'string' || !Number.isSafeInteger(wins) || wins < 1 || wins > mostWins) throw new Invalid('score');
    const now = clock();
    sql('BEGIN IMMEDIATE').run();
    try {
      const attempt = sql('SELECT started FROM runs WHERE run = ? AND player = ?').get(run, id);
      if (!attempt || now - attempt.started >= lifetime || now - attempt.started < wins * msPerWin) {
        throw new Invalid('score');
      }
      sql('DELETE FROM runs WHERE run = ?').run(run);
      sql('INSERT INTO scores(player, wins, finished) VALUES (?, ?, ?)').run(id, wins, now);
      const result = { week: board('week', id, now).me, all: board('all', id, now).me };
      sql('COMMIT').run();
      return result;
    } catch (error) {
      sql('ROLLBACK').run();
      throw error;
    }
  }

  return {
    board, score,
    create(input) {
      const id = randomUUID();
      const key = randomBytes(32).toString('hex');
      sql('INSERT INTO players VALUES (?, ?, ?)').run(id, nickname(input), hash(key));
      return { id, key };
    },
    authenticate(id, key) {
      const player = sql('SELECT digest FROM players WHERE id = ?').get(id);
      return !!player && timingSafeEqual(player.digest, hash(key));
    },
    list: () => sql('SELECT id, name FROM players ORDER BY name').all(),
    rename(id, name) {
      if (!sql('UPDATE players SET name = ? WHERE id = ?').run(nickname(name), id).changes) throw new Invalid('player');
    },
    remove(id) {
      if (!sql('DELETE FROM players WHERE id = ?').run(id).changes) throw new Invalid('player');
    },
    open(id) {
      const now = clock();
      const run = randomUUID();
      sql('DELETE FROM runs WHERE started <= ?').run(now - lifetime);
      sql('INSERT INTO runs VALUES (?, ?, ?)').run(run, id, now);
      return { run };
    },
  };
}
