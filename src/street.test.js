import { expect, test } from 'vitest';
import { groupIndex, pathPoint } from './street.js';

test('start at the next challenge, then keep even the first place during this visit', () => {
  expect(groupIndex(6, 3)).toBe(3);
  expect(groupIndex(6, 3, 0)).toBe(0);
  expect(groupIndex(6, -1)).toBe(0);
  for (const size of [6, 10, 15]) expect(groupIndex(size, 0, size)).toBe(size - 1);
});

test('wide maps turn at the fourth and eighth steps', () => {
  expect(Array.from({ length: 12 }, (_, i) => pathPoint(i, 4))).toEqual([
    [1, 1], [2, 1], [3, 1], [4, 1], [4, 2], [3, 2], [2, 2], [1, 2], [1, 3], [2, 3], [3, 3], [4, 3],
  ]);
});

test('the path turns without skipping a step', () => {
  expect(Array.from({ length: 12 }, (_, i) => pathPoint(i))).toEqual([
    [1, 1], [2, 1], [3, 1], [3, 2], [2, 2], [1, 2], [1, 3], [2, 3], [3, 3], [3, 4], [2, 4], [1, 4],
  ]);
});
