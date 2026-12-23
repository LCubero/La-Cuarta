import { expect, test } from 'vitest';
import { startStreak, playStreak, streakTurn } from './streak.js';

const hit = { wall: true, stopped: true, gap: 0.2 };

test('touch and cuarta each win one coin', () => {
  const s = playStreak(startStreak(), hit);
  expect(playStreak(s, { wall: true, touch: true })).toEqual({ lives: 3, wins: 2, over: false });
});

test.each([{ invalid: true }, { wall: false }, { stopped: false }])('free repeat %o', flags => {
  const s = startStreak();
  expect(playStreak(s, { ...hit, ...flags })).toBe(s);
});

test('third miss or exit ends the run', () => {
  let s = playStreak(startStreak(), { ...hit, gap: 0.21 });
  expect(s.lives).toBe(2);
  for (let i = 0; i < 2; i++) s = playStreak(s, { wall: true, left: true });
  expect(s).toEqual({ lives: 0, wins: 0, over: true });
  expect(playStreak(s, hit)).toBe(s);
});

test('every fifth coin gives a life back, never above three', () => {
  let s = { lives: 1, wins: 4, over: false };
  expect((s = playStreak(s, hit))).toEqual({ lives: 2, wins: 5, over: false });
  expect(playStreak({ lives: 3, wins: 9, over: false }, hit).lives).toBe(3);
});

test('starts straight and introduces obstacles and lateral movement', () => {
  expect(streakTurn(0, () => 0)).toMatchObject({ coin: { x: 0 }, obstacles: [] });
  const turns = Array.from({ length: 100 }, (_, i) => streakTurn(30, () => i / 100));
  expect(turns.some(t => !t.place && t.obstacles.length && t.coin.x)).toBe(true);
  expect(new Set(turns.map(t => t.yard)).size).toBeGreaterThan(1);
});

test('only the first coin waits straight ahead', () => {
  for (let i = 0; i < 20; i++) {
    expect(streakTurn(0, () => i / 20).coin.x).toBe(0);
    for (let n = 1; n < 6; n++) expect(Math.abs(streakTurn(n, () => i / 20).coin.x)).toBeGreaterThan(0.08);
  }
});
