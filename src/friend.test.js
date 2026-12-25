import { expect, it } from 'vitest';
import { LEVELS } from './levels.js';
import { friendLink, parseFriend, canSave } from './friend.js';

it('round trips both limits for every map challenge', () => {
  for (const level of LEVELS) {
    for (const used of [level.coins.length, level.throws]) {
      const url = friendLink('https://l4.ld9.dev/', level, used);
      expect(url).toBe(`https://l4.ld9.dev/#reto=${level.id}.${used}`);
      expect(parseFriend(new URL(url).hash)).toEqual({ level, used });
    }
  }
});

it.each(['', '#otro=barrio-1.1', '#reto=dia-20261225.2', '#reto=foo.2', '#reto=playa-7.2',
  '#reto=barrio-1.0', '#reto=barrio-1.7', '#reto=barrio-1.', '#reto=barrio-1.-1',
  '#reto=barrio-1.01', '#reto=barrio-1.1.5', '#reto=barrio-1.1e0', '#reto=barrio-1.1&x=2',
  '#reto=barrio-1.1 ', '#reto=<img>.1'])('ignores %j', hash => {
  expect(parseFriend(hash)).toBeNull();
});

it('only saves a friend attempt if the map allowed it at launch', () => {
  const friend = parseFriend('#reto=barrio-2.2');
  expect(canSave(friend, {})).toBe(false);
  expect(canSave(friend, { 'barrio-1': 1 })).toBe(true);
  expect(canSave(null, {})).toBe(true);
});
