// Designs to win by playing. What is unlocked follows from the saved records.
import { totalStars } from './levels.js';
import { SHOP, saveOrder } from './shop.js';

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
].map((coin, i) => ({ ...coin, type: 'coin', price: 0, group: i < 5 ? 'Se ganan jugando' : 'Grandes hazañas' }));

const rewards = {
  trail: [
    ['abejitas', 'Abejitas'],
    ['plumitas', 'Plumitas'],
    ['lunas', 'Lunas'],
    ['lluvia', 'Lluvia'],
    ['rayitos', 'Rayitos'],
    ['diamantes', 'Diamantes'],
    ['cerezas', 'Cerezas'],
    ['planetas', 'Planetas'],
    ['caracoles', 'Caracoles'],
    ['peces', 'Peces'],
  ],
  graffiti: [
    ['apodo', 'Tu apodo'],
    ['solcito', 'Solcito'],
    ['nube', 'Nube'],
    ['celeste', 'Arco celeste'],
    ['flor', 'Flor'],
    ['tambor', 'Tambor'],
    ['casete', 'Casete'],
    ['trompeta', 'Trompeta'],
    ['patineta', 'Patineta'],
    ['papalote', 'Papalote'],
  ],
  footprint: [
    ['herradura', 'Herradura'],
    ['escalera', 'Escalera'],
    ['ruedas', 'Ruedas'],
    ['lapiz', 'Lápiz'],
    ['tenedor', 'Tenedor'],
    ['martillo', 'Martillo'],
    ['llave', 'Llave'],
    ['garras', 'Garras'],
    ['dragon', 'Dragón'],
    ['momia', 'Momia'],
  ],
};

// Share award and daily milestones, but spread wins across intermediate scores.
const milestones = {
  trail: [1, 4, 2, 7, 15],
  graffiti: [0, 3, 3, 8, 25],
  footprint: [2, 5, 4, 9, 35],
};
const earned = Object.entries(rewards).flatMap(([type, designs]) =>
  designs.map(([id, name], i) => {
    if (id === 'apodo') return SHOP.find(item => item.id === id);
    const { group, text, need } = COINS[i];
    const design = { id, name, type, group, price: 0, text, need };
    const [first, next, short, long, last] = milestones[type];
    if (need.type === 'stars') {
      const goal = i === 0 ? first : i === 1 ? next : last;
      design.need = stars(goal);
      design.text = goal === 1 ? 'Consigue una estrella en Retos.' : `Consigue ${goal} estrellas en Retos.`;
    } else if (need.type === 'streak') {
      const goal = i < 5 ? short : long;
      design.need = { type: 'streak', goal };
      design.text = `Gana ${goal} monedas en una racha.`;
    }
    return design;
  }));

export function catalogue(type) {
  const prizes = type === 'coin' ? COINS : earned.filter(i => i.type === type);
  return [...prizes, ...SHOP.filter(item => item.type === type && item.price)];
}

export function available(item, prefs, nickname) {
  if (!item.need) return !!prefs.owned?.includes(item.id);
  if (item.need.type === 'nickname') return !!nickname;
  const { now, goal } = progressOf(item, prefs);
  return now >= goal;
}

export function wardrobe(prefs) {
  const purchases = SHOP.filter(i => i.price && prefs.owned?.includes(i.id)).length;
  const worn = [prefs.coin !== 'cuarta' && prefs.coin, prefs.trail, prefs.footprint].filter(Boolean).length;
  return { purchases, worn };
}

export function progressOf({ need }, prefs) {
  const now = {
    nickname: () => 0,
    stars: () => totalStars(prefs.progress ?? {}),
    award: () => Number(prefs.awards?.includes(need.id) ?? false),
    streak: () => prefs.streak ?? 0,
    days: () => prefs.daily?.best ?? 0,
  }[need.type]();
  return { now: Math.min(now, need.goal), goal: need.goal };
}

export const ALL_COINS = [...COINS, ...saveOrder.filter(item => item.type === 'coin')];

export const unlocked = prefs => ALL_COINS.filter(item => available(item, prefs)).map(item => item.id);
