import { expect, test } from 'vitest';
import { rankPages, route, retoLabel, stalls, designState, continuation, nearest } from './menu.js';
import { LEVELS } from './levels.js';

test('ranking pages exclude the podium and stop at fifty', () => {
  const top = Array.from({ length: 60 }, (_, i) => ({ place: i + 1 }));
  expect(rankPages(top).map(g => g.name)).toEqual(['4 a 13', '14 a 23', '24 a 33', '34 a 43', '44 a 50']);
  expect(rankPages(top.slice(0, 3))).toEqual([]);
  expect(rankPages(top.slice(0, 13))).toHaveLength(1);
  for (const [place, page] of [[1,-1], [3,-1], [4,0], [13,0], [14,1], [50,4], [51,-1], [undefined,-1]]) {
    expect(rankPages(top, place).findIndex(g => g.mine)).toBe(page);
  }
});

test('result path stays on the map and labels the actual next challenge', () => {
  expect(route(LEVELS[0])).toEqual(LEVELS.slice(0, 3));
  expect(route(LEVELS[8])).toEqual(LEVELS.slice(7, 10));
  expect(route(LEVELS.at(-1))).toEqual(LEVELS.slice(-3));
  expect(retoLabel(LEVELS[7])).toBe('Reto 8: La cuesta');
  expect(retoLabel(LEVELS[9])).toBe('Reto 10: ' + LEVELS[9].name);
});

test('one stall per group, opening at the equipped design', () => {
  const items = Array.from({ length: 17 }, (_, id) => ({ id, group: 'Pared' }));
  const list = [{ group: 'Otra' }, ...items];
  const { groups, initial } = stalls(list, item => item.id === 16);
  expect(groups.map(g => g.items.length)).toEqual([1, 17]);
  expect(initial).toBe(1);
  expect(stalls(list, () => false).initial).toBe(0);
});

test.each([
  ['streak', 3, 5, 'Monedas: 3 de 5'],
  ['stars', 12, 45, 'Estrellas: 12 de 45'],
  ['days', 1, 3, 'Días: 1 de 3'],
])('selection shows the requirement and %s progress', (type, now, goal, count) => {
  const item = { text: 'Gana jugando.', need: { type, goal } };
  expect(designState(item, { locked: true, progress: { now, goal } }).detail).toBe(item.text + ' ' + count);
});

test('selection separates choosing, confirming and using', () => {
  expect(designState({ price: 1 }, { available: 1, pending: true })).toMatchObject({ detail: '¿Comprar por 1 estrella?', action: 'Sí, comprar' });
  const coin = { price: 4 };
  expect(designState(coin, { active: true, owned: true })).toMatchObject({ badge: 'En uso', action: '' });
  expect(designState(coin, { owned: true })).toMatchObject({ badge: 'Tuya', action: 'Usar' });
  expect(designState(coin, { available: 4 }).action).toBe('Comprar');
  expect(designState(coin, { available: 4, pending: true }).detail).toBe('¿Comprar por 4 estrellas?');
  expect(designState(coin, { available: 3 }).detail).toBe('Falta 1 estrella');
  expect(designState(coin, { available: 2 }).detail).toBe('Faltan 2 estrellas');
  expect(designState({ text: 'Gana' }, { locked: true })).toMatchObject({ badge: 'Por ganar', detail: 'Gana', action: '' });
  expect(designState({ type: 'graffiti' }, { owned: true })).toMatchObject({ badge: 'Tuyo', action: 'Colocar' });
});
test('continue at the first playable unfinished challenge, then improve stars', () => {
  expect(continuation({})).toBe(LEVELS[0]);
  const progress = Object.fromEntries(LEVELS.map(l => [l.id, 3]));
  progress[LEVELS[1].id] = 1;
  expect(continuation(progress)).toBe(LEVELS[1]);
  delete progress[LEVELS[9].id];
  expect(continuation(progress)).toBe(LEVELS[9]);
  progress[LEVELS[9].id] = progress[LEVELS[1].id] = 3;
  expect(continuation(progress)).toBeUndefined();
});
test('won first, then nearest by fraction, then unmeasured', () => {
  const list = nearest([{ id: 'a' }, { id: 'b', key: 'wins', goal: 100 }, { id: 'c', key: 'wins', goal: 25 }, { id: 'd' }], ['d'], { wins: 7 });
  expect(list.map(a => a.id)).toEqual(['d', 'c', 'b', 'a']);
  expect(list[1].now).toBe(7);
});

test('the historical note accompanies every price and ownership state', () => {
  const coin = { type: 'coin', price: 1, text: 'Año de ejemplo' };
  for (const state of [{ available: 0 }, { available: 1 }, { available: 1, pending: true }, { owned: true }, { owned: true, active: true }]) {
    expect(designState(coin, state).detail).toContain(coin.text);
  }
});
