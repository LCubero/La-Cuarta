import { DatabaseSync } from 'node:sqlite';
import { ranking } from './ranking.js';

const [command, id, name, ...extra] = process.argv.slice(2);
const db = new DatabaseSync(process.env.DB_PATH || 'ranking.sqlite');
try {
  const game = ranking(db);
  if (command === 'list' && id === undefined) console.table(game.list());
  else if (command === 'rename' && id && name && !extra.length) game.rename(id, name);
  else if (command === 'delete' && id && name === undefined) game.remove(id);
  else throw new Error();
} catch {
  console.error('Compruebe la base, el id y el apodo. Uso: list | rename ID "Apodo" | delete ID');
  process.exitCode = 1;
} finally {
  db.close();
}
