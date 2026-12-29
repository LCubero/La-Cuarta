import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { cleanName } from './names.js';

const day = 86400000;
const lifetime = 6 * 3600000;
// One win needs aiming, a flight and its result. Even skipping every wait, nobody keeps a pace of one coin a second.
const msPerWin = 1000;
const mostWins = 999;
const codeLife = 10 * 60000;
// Room for over ten thousand full saves. The disk also holds three copies and one in the making.
const mostBytes = 100 * 1024 * 1024;
// 32 signs, without the ones that look alike: 0 O 1 I.
const signs = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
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

export function ranking(db, clock = Date.now, most = mostBytes) {
  const sql = text => db.prepare(text);
  sql('PRAGMA foreign_keys = ON').run();
  sql('PRAGMA busy_timeout = 3000').run();
  sql(`PRAGMA max_page_count = ${Math.floor(most / sql('PRAGMA page_size').get().page_size)}`).get();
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
  sql('CREATE INDEX IF NOT EXISTS scores_player ON scores(player)').run();
  // The first device is known in `players`; the connected ones, here.
  sql(`CREATE TABLE IF NOT EXISTS devices (
    digest BLOB PRIMARY KEY, player TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE
  )`).run();
  sql(`CREATE TABLE IF NOT EXISTS links (
    player TEXT PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
    digest BLOB NOT NULL, expires INTEGER NOT NULL
  )`).run();
  sql(`CREATE TABLE IF NOT EXISTS saves (
    player TEXT PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE, save TEXT NOT NULL
  )`).run();
  // Saves of the identities that joined a player, until one of its devices has them.
  sql(`CREATE TABLE IF NOT EXISTS inherited (
    seq INTEGER PRIMARY KEY AUTOINCREMENT, player TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    save TEXT NOT NULL
  )`).run();

  function atomic(work) {
    sql('BEGIN IMMEDIATE').run();
    try {
      const result = work();
      sql('COMMIT').run();
      return result;
    } catch (error) {
      // A full database may have rolled back by itself.
      if (db.isTransaction) sql('ROLLBACK').run();
      throw error;
    }
  }

  /** The boards only show the best ever and the best of the week: the rest would just slow them down. */
  function prune(id, now) {
    const best = 'SELECT seq FROM scores WHERE player = ? AND finished >= ? ORDER BY wins DESC, seq LIMIT 1';
    sql(`DELETE FROM scores WHERE player = ? AND seq NOT IN (SELECT * FROM (${best}) UNION SELECT * FROM (${best}))`)
      .run(id, id, 0, id, monday(now));
  }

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
    return atomic(() => {
      const attempt = sql('SELECT started FROM runs WHERE run = ? AND player = ?').get(run, id);
      if (!attempt || now - attempt.started >= lifetime || now - attempt.started < wins * msPerWin) {
        throw new Invalid('score');
      }
      sql('DELETE FROM runs WHERE run = ?').run(run);
      sql('INSERT INTO scores(player, wins, finished) VALUES (?, ?, ?)').run(id, wins, now);
      prune(id, now);
      return { week: board('week', id, now).me, all: board('all', id, now).me };
    });
  }

  /** A device with a valid code becomes the player who asked for it; `other` is who it was until now. */
  function join(code, other) {
    if (typeof code !== 'string') throw new Invalid('code');
    const now = clock();
    return atomic(() => {
      const found = sql('SELECT player FROM links WHERE digest = ? AND expires > ?')
        .get(hash(code.toUpperCase().replace(/[^A-Z0-9]/g, '')), now);
      if (!found || found.player === other) throw new Invalid('code');
      const id = found.player;
      const key = randomBytes(32).toString('hex');
      sql('DELETE FROM links WHERE player = ?').run(id);
      sql('INSERT INTO devices VALUES (?, ?)').run(hash(key), id);
      if (other) {
        // With new numbers: a device may be about to confirm the ones it has already read.
        sql('INSERT INTO inherited(player, save) SELECT ?, save FROM inherited WHERE player = ? ORDER BY seq').run(id, other);
        sql('INSERT INTO inherited(player, save) SELECT ?, save FROM saves WHERE player = ?').run(id, other);
        sql('UPDATE scores SET player = ? WHERE player = ?').run(id, other);
        sql('DELETE FROM players WHERE id = ?').run(other);
        prune(id, now);
      }
      return { id, key, name: sql('SELECT name FROM players WHERE id = ?').get(id).name };
    });
  }

  return {
    board, score, join,
    create(input) {
      const id = randomUUID();
      const key = randomBytes(32).toString('hex');
      sql('INSERT INTO players VALUES (?, ?, ?)').run(id, nickname(input), hash(key));
      return { id, key };
    },
    authenticate(id, key) {
      const own = hash(key);
      return sql('SELECT digest FROM players WHERE id = ? UNION ALL SELECT digest FROM devices WHERE player = ?')
        .all(id, id).some(({ digest }) => timingSafeEqual(digest, own));
    },
    link(id) {
      const code = Array.from(randomBytes(8), n => signs[n % 32]).join('');
      sql('INSERT OR REPLACE INTO links VALUES (?, ?, ?)').run(id, hash(code), clock() + codeLife);
      return { code: code.slice(0, 4) + '-' + code.slice(4) };
    },
    /** Joining takes the row away: that is how the device that shows the code knows. */
    linked(id) {
      const row = sql('SELECT expires FROM links WHERE player = ?').get(id);
      return { state: !row ? 'used' : row.expires > clock() ? 'waiting' : 'expired' };
    },
    /** Only the device that asks stays connected. */
    alone(id, key) {
      atomic(() => {
        sql('UPDATE players SET digest = ? WHERE id = ?').run(hash(key), id);
        sql('DELETE FROM devices WHERE player = ?').run(id);
        sql('DELETE FROM links WHERE player = ?').run(id);
      });
    },
    saved: id => ({
      save: JSON.parse(sql('SELECT save FROM saves WHERE player = ?').get(id)?.save ?? 'null'),
      inherited: sql('SELECT seq, save FROM inherited WHERE player = ? ORDER BY seq').all(id)
        .map(({ seq, save }) => ({ seq, save: JSON.parse(save) })),
    }),
    /** The game checks what it reads: here it is only a small object of its owner. `joined` is the last inherited save it includes. */
    store(id, save, joined = 0) {
      if (!save || typeof save !== 'object' || Array.isArray(save) || !Number.isSafeInteger(joined)) throw new Invalid('save');
      atomic(() => {
        sql('INSERT OR REPLACE INTO saves VALUES (?, ?)').run(id, JSON.stringify(save));
        sql('DELETE FROM inherited WHERE player = ? AND seq <= ?').run(id, joined);
      });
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
