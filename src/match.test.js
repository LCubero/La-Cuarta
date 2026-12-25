import { expect, test } from 'vitest';
import { advice, duel, handoff, play, practice } from './match.js';

const pose = { p: { z: 0.9 } };
const from = { x: 0.5, z: 3 };
const shot = { wall: true, stopped: true, gap: Infinity };
const open = duel(0.1);
const next = play(open, shot, pose, from);

test('pass only between people, not when the scorer opens the next round', () => {
  expect(handoff(next, 1, null)).toBe(true);
  expect(handoff(next, 1, { name: 'Bot' })).toBe(false);
  const scored = play(next, { ...shot, gap: 0.1 }, pose, from);
  expect(handoff(scored, 2, null)).toBe(false);
  expect(handoff(play(next, shot, pose, from), 2, null)).toBe(true);
});

test('draw chooses either starter', () => {
  expect(open.turn).toBe(1);
  expect(duel(0.8).turn).toBe(2);
});
test('opening leaves a target, locks only distance and scores nothing', () => {
  expect(next).toMatchObject({ turn: 2, target: pose, spot: { z: 3 }, scores: [0, 0] });
});
test.each([[0.199, 4], [0.2, 4], [0.201, 0]])('gap %s m decides the round with bonuses', (gap, award) => {
  const result = play(next, { ...shot, gap }, {}, from);
  expect(result.scores).toEqual([0, award]);
  expect(result.target === null).toBe(Boolean(award));
});
test('each player earns costado from their own side, not the opening side', () => {
  expect(next.spot).toEqual({ z: 3 });
  const center = { x: 0, z: 3 };
  const win = { ...shot, gap: 0 };
  expect(play(next, win, pose, center).award).toBe(3);
  expect(play(play(open, shot, pose, center), win, pose, from).award).toBe(4);
});

test('touch wins even after separation', () => {
  expect(play(next, { ...shot, touch: true }, pose, from).scores).toEqual([0, 5]);
});
test('miss leaves the new coin and passes the turn', () => {
  const coin = { p: { z: 0.1 } };
  expect(play(next, shot, coin, from)).toMatchObject({ target: coin, turn: 1, spot: { z: 3 } });
});
test('starter alternates independently of winner and can pick another spot', () => {
  const missed = play(next, shot, pose, from);
  expect(play(missed, { ...shot, gap: 0 }, pose, from)).toMatchObject({ starter: 2, turn: 2, spot: null });
});
test.each([{ wall: false }, { invalid: true, touch: true }, { stopped: false }])('repeat %j', flags => {
  expect(play(next, { ...shot, ...flags }, {}, from)).toMatchObject({ turn: 2, target: pose, scores: [0, 0] });
});
test('left yard keeps the target and passes', () => {
  expect(play(next, { ...shot, left: true }, {}, from)).toMatchObject({ turn: 1, target: pose });
});
test('lost opening passes the opening', () => {
  expect(play(open, { ...shot, left: true }, {}, from)).toMatchObject({ turn: 2, starter: 2, target: null, spot: null });
});
test.each([5, 8])('first to reach or pass ten ends play from %i', initial => {
  const end = play({ ...next, goal: 10, scores: [0, initial] }, { ...shot, touch: true }, pose, from);
  expect(end.winner).toBe(2);
  expect(play(end, shot, pose, from)).toEqual(end);
});
test.each([[undefined, 2], [5, 2], [10, null]])('five points with goal %s', (goal, winner) => {
  const opened = play(duel(0.1, goal), shot, pose, from);
  expect(play(opened, { ...shot, touch: true }, pose, from).winner).toBe(winner);
});
test('practice repeats freely but only pays once per target', () => {
  const win = play(practice(pose, 2), { ...shot, gap: 0 }, {}, from);
  expect(win.scores[0]).toBe(6);
  expect(play(win, { ...shot, touch: true }, {}, from)).toMatchObject({ turn: 1, scores: [6, 0], target: pose });
});

const at = (x, z) => ({ p: { x, z } });
test.each([
  [at(0, 1.2), at(0, 0.5), 'Un poco más suave.'],
  [at(0, 0.3), at(0.1, 0.9), 'Un poco más fuerte.'],
  [at(0.6, 0.5), at(0, 0.6), 'Apunta más a la izquierda.'],
  [at(-0.6, 0.5), at(0, 0.6), 'Apunta más a la derecha.'],
])('a miss says how to correct', (coin, target, text) => {
  expect(advice(coin, target)).toBe(text);
});
