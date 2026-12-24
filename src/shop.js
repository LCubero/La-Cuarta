import { totalStars } from './levels.js';

export const SHOP = [
  { id: 'luna', type: 'coin', name: 'Media luna', price: 4 },
  { id: 'pez', type: 'coin', name: 'Pez', price: 7 },
  { id: 'rayo', type: 'coin', name: 'Relámpago', price: 9 },
  { id: 'gato', type: 'coin', name: 'Gato lunar', price: 15 },
  { id: 'hielo', type: 'trail', name: 'Hielo', price: 5 },
  { id: 'brasa', type: 'trail', name: 'Brasa', price: 7 },
  { id: 'menta', type: 'trail', name: 'Menta', price: 9 },
  { id: 'olas', type: 'graffiti', name: 'Olas', price: 4 },
  { id: 'sierra', type: 'graffiti', name: 'Cumbres', price: 6 },
  { id: 'brote', type: 'graffiti', name: 'Brote', price: 7 },
  { id: 'alas', type: 'graffiti', name: 'Alas', price: 10 },
];

export function balance(prefs) {
  const spent = SHOP.reduce((sum, item) => sum + (prefs.owned?.includes(item.id) ? item.price : 0), 0);
  return Math.max(0, totalStars(prefs.progress ?? {}) - spent);
}

export function buy(prefs, id) {
  const item = SHOP.find(i => i.id === id);
  if (!item || prefs.owned?.includes(id) || balance(prefs) < item.price) return false;
  prefs.owned = [...(prefs.owned ?? []), id];
  if (item.type !== 'graffiti') prefs[item.type] = id;
  return true;
}
