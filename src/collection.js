// Fictional coins to win by playing. What is unlocked follows from the saved records.
import { totalStars } from './levels.js';
import { SHOP } from './shop.js';

const stars = (goal) => ({ type: 'stars', goal });
const award = (id) => ({ type: 'award', id, goal: 1 });

export const COINS = [
  { id: 'cuarta', name: 'La Cuarta', text: 'Tu primera moneda.', need: stars(0) },
  { id: 'colibri', name: 'Colibrí', text: 'Consigue 3 estrellas en Retos.', need: stars(3) },
  { id: 'carreta', name: 'Carreta', text: 'Supera los cinco primeros retos de un lugar.', need: award('yard') },
  { id: 'cafe', name: 'Cafetal', text: 'Gánale un duelo a Beto.', need: award('beto') },
  { id: 'tucan', name: 'Tucán', text: 'Gana 5 monedas en una racha.', need: { type: 'streak', goal: 5 } },
  { id: 'marimba', name: 'Marimba', text: 'Gánale un duelo a Don Memo.', need: award('memo') },
  { id: 'volcan', name: 'Volcán', text: 'Gana 10 monedas en una racha.', need: { type: 'streak', goal: 10 } },
  { id: 'tren', name: 'Tren', text: 'Supera el reto del día 3 días seguidos.', need: { type: 'days', goal: 3 } },
  { id: 'orquidea', name: 'Orquídea', text: 'Gánale un duelo a Abuela Luz.', need: award('luz') },
  { id: 'sol', name: 'Sol de verano', text: 'Consigue 45 estrellas en Retos.', need: stars(45) },
].map(coin => ({ ...coin, group: 'Se ganan jugando' }));

export function wardrobe(prefs) {
  const purchases = SHOP.filter(i => i.price && prefs.owned?.includes(i.id)).length;
  const worn = [prefs.coin !== 'cuarta' && prefs.coin, prefs.trail, prefs.footprint].filter(Boolean).length;
  return { purchases, worn };
}

export function progressOf({ need }, prefs) {
  const now = {
    stars: () => totalStars(prefs.progress ?? {}),
    award: () => Number(prefs.awards?.includes(need.id) ?? false),
    streak: () => prefs.streak ?? 0,
    days: () => prefs.daily?.best ?? 0,
  }[need.type]();
  return { now: Math.min(now, need.goal), goal: need.goal };
}

export const ALL_COINS = [...COINS, ...SHOP.filter(item => item.type === 'coin')];

export const unlocked = (prefs) =>
  ALL_COINS.filter((coin) => {
    if (!coin.need) return prefs.owned?.includes(coin.id);
    const { now, goal } = progressOf(coin, prefs);
    return now >= goal;
  }).map((coin) => coin.id);
