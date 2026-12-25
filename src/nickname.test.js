import { expect, test } from 'vitest';
import { nameLines } from './murals.js';
import { load, save } from './store.js';
import { SHOP, balance } from './shop.js';

test.each([
  ['Sol', ['SOL']],
  ['L. Diego', ['L. DIEGO']],
  ['Marco Noguera', ['MARCO', 'NOGUERA']],
  ['la_reina_del_sur', ['LA_REINA', 'DEL_SUR']],
  ['Ñandúveloz123456', ['ÑANDÚVEL', 'OZ123456']],
])('%s is painted in lines that stay readable', (name, lines) => {
  expect(nameLines(name)).toEqual(lines);
});

test('the nickname costs nothing and its copies are kept without buying it', () => {
  expect(SHOP.find(i => i.id === 'apodo').price).toBe(0);
  expect(balance({ progress: { 'barrio-1': 3 }, owned: [] })).toBe(3);
  let saved = null;
  const storage = { getItem: () => saved, setItem: (_, value) => { saved = value; } };
  const murals = { apodo: { x: 0, y: 1.12, size: 0.85 }, 'apodo:2': { x: 0.45, y: 1.65, size: 0.6 } };
  save({ ...load(storage), murals: { ...murals, olas: { x: 0, y: 1, size: 0.6 } } }, storage);
  expect(load(storage).murals).toEqual(murals);
  expect(load(storage).owned).toEqual([]);
});
