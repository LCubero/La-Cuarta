import { LEVELS, isOpen } from './levels.js';

export function friendLink(address, level, used) {
  return `${address}#reto=${level.id}.${used}`;
}

export function parseFriend(hash) {
  const match = /^#reto=([a-z]+-\d+)\.([1-9]\d*)$/.exec(hash);
  if (!match) return null;
  const level = LEVELS.find(l => l.id === match[1]);
  const used = Number(match[2]);
  if (!level || used < level.coins.length || used > level.throws) return null;
  return { level, used };
}

export function canSave(friend, progress) {
  return !friend || isOpen(LEVELS.indexOf(friend.level), progress);
}
