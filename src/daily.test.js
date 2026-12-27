import { expect, test } from 'vitest';
import { dailyLevel, today, finishDaily } from './daily.js';

test('local day even close to midnight', () => {
  expect(today(new Date(2026, 0, 2, 0, 1))).toBe('2026-01-02');
  expect(today(new Date(2026, 0, 2, 23, 59))).toBe('2026-01-02');
});

test('repeatable, different challenges on adjacent days', () => {
  let previous;
  const seen = new Set();
  for (let i = 0; i < 400; i++) {
    const day = today(new Date(2026, 11, 1 + i));
    const level = dailyLevel(day);
    expect(level.id).toBe('dia-' + day);
    expect(level).toEqual(dailyLevel(day));
    expect(level.yard).not.toBe(previous);
    previous = level.yard;
    seen.add(level.coins.length);
  }
  expect(seen).toEqual(new Set([1, 2, 3]));
});

const dayAt = n => new Date(n * 86400000).toISOString().slice(0, 10);

test('each shuffled cycle deals the same sixty names, even across the epoch', () => {
  let last, previous;
  for (let cycle = -3; cycle <= 3; cycle++) {
    const names = [];
    for (let i = 0; i < 60; i++) {
      const level = dailyLevel(dayAt(cycle * 60 + i));
      expect(level.yard).not.toBe(last);
      last = level.yard;
      names.push(level.name);
    }
    expect(new Set(names).size).toBe(60);
    if (previous) {
      expect(names).not.toEqual(previous);
      expect(new Set(names)).toEqual(new Set(previous));
    }
    previous = names;
  }
});

const d = { last: '2028-02-29', stars: 2, streak: 4, best: 4 };
test('only best win per day', () => {
  expect(finishDaily(d, d.last, 1)).toEqual(d);
  expect(finishDaily(d, d.last, 3)).toEqual({ ...d, stars: 3 });
});
test('next day across leap month', () => {
  expect(finishDaily(d, '2028-03-01', 1)).toEqual({ last: '2028-03-01', stars: 1, streak: 5, best: 5 });
});
test('skipping a day starts again and keeps the longest run', () => {
  expect(finishDaily(d, '2028-03-02', 1)).toEqual({ last: '2028-03-02', stars: 1, streak: 1, best: 4 });
});
test('loss or clock rollback does not overwrite a win', () => {
  expect(finishDaily(d, '2028-03-01', 0)).toEqual(d);
  expect(finishDaily(d, '2028-02-28', 3)).toEqual(d);
});
