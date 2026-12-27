import { t } from './i18n.js';
import { bonuses, judge, points } from './shot.js';

export function duel(draw, goal = 5) {
  const starter = draw < 0.5 ? 1 : 2;
  return { goal, starter, turn: starter, scores: [0, 0], spot: null, target: null, winner: null };
}

export function handoff(game, shooter, rival) {
  return !rival && game.turn !== shooter;
}

export function practice(target, score) {
  return { solo: true, turn: 1, scores: [score, 0], target, paid: false };
}

export function play(game, shot, coin, from) {
  if (game.winner) return game;
  const { target, turn, starter } = game;
  const kind = judge(shot);
  const next = { ...game, kind, award: 0 };
  if (kind === 'repeat' || kind === 'timeout') return next;
  const other = 3 - turn;
  if (!target) {
    if (kind === 'left') return { ...next, starter: other, turn: other };
    return { ...next, kind: 'opened', turn: other, target: coin, spot: { z: from.z } };
  }

  const award = game.paid ? 0 : points(kind, bonuses(from, target.p));
  if (!award) {
    if (game.solo) return next;
    return { ...next, turn: other, target: kind === 'left' ? target : coin };
  }
  const scores = [...game.scores];
  scores[turn - 1] += award;
  const won = { ...next, scores, award };
  if (game.solo) return { ...won, paid: true };
  if (scores[turn - 1] >= game.goal) return { ...won, winner: turn };
  return { ...won, starter: 3 - starter, turn: 3 - starter, target: null, spot: null };
}

/** How to correct a miss, from where the coin stopped. More strength ends further from the wall. */
export function advice(coin, target) {
  const x = coin.p.x - target.p.x;
  const z = coin.p.z - target.p.z;
  if (Math.abs(x) > Math.abs(z)) return x > 0 ? t('Apunta más a la izquierda.') : t('Apunta más a la derecha.');
  return z > 0 ? t('Un poco más suave.') : t('Un poco más fuerte.');
}
