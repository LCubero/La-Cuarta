import { t } from './i18n.js';
// Designs to win by playing. What is unlocked follows from the saved records.
import { totalStars } from './levels.js';
import { SHOP, saveOrder } from './shop.js';

const stars = (goal) => ({ type: 'stars', goal });
const award = (id) => ({ type: 'award', id, goal: 1 });

export const COINS = [
  { id: 'cuarta', name: t('La Cuarta'), text: t('Tu primera moneda.'), need: stars(0) },
  { id: 'colibri', name: t('Colibrí'), text: t('Consigue 3 estrellas en Retos.'), need: stars(3) },
  { id: 'carreta', name: t('Carreta'), text: t('Supera los cinco primeros retos de un lugar.'), need: award('yard') },
  { id: 'cafe', name: t('Cafetal'), text: t('Gánale un duelo a Beto.'), need: award('beto') },
  { id: 'tucan', name: t('Tucán'), text: t('Gana 5 monedas en una racha.'), need: { type: 'streak', goal: 5 } },
  { id: 'marimba', name: t('Marimba'), text: t('Gánale un duelo a Don Memo.'), need: award('memo') },
  { id: 'volcan', name: t('Volcán'), text: t('Gana 10 monedas en una racha.'), need: { type: 'streak', goal: 10 } },
  { id: 'tren', name: t('Tren'), text: t('Supera el reto del día 3 días seguidos.'), need: { type: 'days', goal: 3 } },
  { id: 'orquidea', name: t('Orquídea'), text: t('Gánale un duelo a Abuela Luz.'), need: award('luz') },
  { id: 'sol', name: t('Sol de verano'), text: t('Consigue 45 estrellas en Retos.'), need: stars(45) },
].map((coin, i) => ({ ...coin, type: 'coin', price: 0, groupId: i < 5 ? 'play' : 'feats', group: i < 5 ? t('Se ganan jugando') : t('Grandes hazañas') }));

const rewards = {
  trail: [
    ['abejitas', t('Abejitas')],
    ['plumitas', t('Plumitas')],
    ['lunas', t('Lunas')],
    ['lluvia', t('Lluvia')],
    ['rayitos', t('Rayitos')],
    ['diamantes', t('Diamantes')],
    ['cerezas', t('Cerezas')],
    ['planetas', t('Planetas')],
    ['caracoles', t('Caracoles')],
    ['peces', t('Peces')],
  ],
  graffiti: [
    ['apodo', t('Tu apodo')],
    ['solcito', t('Solcito')],
    ['nube', t('Nube')],
    ['celeste', t('Arco celeste')],
    ['flor', t('Flor')],
    ['tambor', t('Tambor')],
    ['casete', t('Casete')],
    ['trompeta', t('Trompeta')],
    ['patineta', t('Patineta')],
    ['papalote', t('Papalote')],
  ],
  footprint: [
    ['herradura', t('Herradura')],
    ['escalera', t('Escalera')],
    ['ruedas', t('Ruedas')],
    ['lapiz', t('Lápiz')],
    ['tenedor', t('Tenedor')],
    ['martillo', t('Martillo')],
    ['llave', t('Llave')],
    ['garras', t('Garras')],
    ['dragon', t('Dragón')],
    ['momia', t('Momia')],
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
    const { group, groupId, text, need } = COINS[i];
    const design = { id, name, type, group, groupId, price: 0, text, need };
    const [first, next, short, long, last] = milestones[type];
    if (need.type === 'stars') {
      const goal = i === 0 ? first : i === 1 ? next : last;
      design.need = stars(goal);
      design.text = goal === 1 ? t('Consigue una estrella en Retos.') : t`Consigue ${goal} estrellas en Retos.`;
    } else if (need.type === 'streak') {
      const goal = i < 5 ? short : long;
      design.need = { type: 'streak', goal };
      design.text = t`Gana ${goal} monedas en una racha.`;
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
