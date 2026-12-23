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
