// Local launcher only, never imported by the game.
import { mkdirSync } from 'node:fs';

mkdirSync('.repo-harness/tmp', { recursive: true });
process.env.HOST = '127.0.0.1';
process.env.PORT = '3000';
process.env.DB_PATH = '.repo-harness/tmp/ranking.sqlite';
