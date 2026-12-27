import { t } from './i18n.js';
import { LEVELS, totalStars } from './levels.js';
import { RIVALS } from './rival.js';
import { YARDS } from './yards.js';
import { COIN, bonuses } from './shot.js';

const records = [
  ['quarter', t('Alcancía'), t('Gana 25 monedas.'), 'wins', 25],
  ['century', t('Centenario'), t('Gana 100 monedas.'), 'wins', 100],
  ['bell', t('Campana'), t('Consigue 5 toques.'), 'touches', 5],
  ['chime', t('Repique'), t('Consigue 25 toques.'), 'touches', 25],
  ['concert', t('Concierto'), t('Consigue 50 toques.'), 'touches', 50],
  ['trio', t('Triplete'), t('Gana 3 duelos contra rivales del juego.'), 'duels', 3],
  ['champion', t('Campeonato'), t('Gana 10 duelos contra rivales del juego.'), 'duels', 10],
  ['spark', t('Mecha'), t('Gana 5 monedas en una racha.'), 'streak', 5],
  ['flame', t('Llama'), t('Gana 10 monedas en una racha.'), 'streak', 10],
  ['blaze', t('Hoguera'), t('Gana 15 monedas en una racha.'), 'streak', 15],
  ['today', t('Al día'), t('Supera el reto del día.'), 'days', 1],
  ['habit', t('Constancia'), t('Supera el reto del día 3 días seguidos.'), 'days', 3],
  ['sky', t('Cielo abierto'), t('Consigue 45 estrellas en Retos.'), 'stars', 45],
  ['galaxy', t('Galaxia'), t('Consigue 105 estrellas en Retos.'), 'stars', 105],
  ['inferno', t('Incendio'), t('Gana 20 monedas en una racha.'), 'streak', 20],
  ['legend', t('Leyenda'), t('Gana 25 monedas en una racha.'), 'streak', 25],
  ['vault', t('Bóveda'), t('Gana 250 monedas.'), 'wins', 250],
  ['resonance', t('Sinfonía'), t('Consigue 100 toques.'), 'touches', 100],
  ['collector', t('Coleccionista'), t('Compra 10 diseños con estrellas.'), 'purchases', 10],
  ['outfit', t('De estreno'), t('Usa a la vez una moneda distinta de La Cuarta, una estela y unas huellas.'), 'worn', 3],
  ['bells', t('En voz baja'), t('Supera un reto de Iglesia.'), 'church', 1],
  ['choir', t('Coro'), t('Supera los 9 retos de Iglesia.'), 'church', 9],
  ['universe', t('Universo'), t('Consigue 162 estrellas en Retos.'), 'stars', 162],
].map(([id, name, text, key, goal]) => ({ id, name, text, key, goal }));

export const AWARDS = [
  ...records,
  { id: 'distance', name: t('De punta a punta'), text: t('Gana desde 3,8 m o más de la pared.') },
  { id: 'tower', name: t('Por las nubes'), text: t('Gana con un tiro que alcance 2 m de altura.') },
  { id: 'power', name: t('Cañonazo'), text: t('Gana con un tiro muy fuerte: 8 metros por segundo o más.') },
  { id: 'corner', name: t('Desde la esquina'), text: t('Gana desde 1,5 m o más a un lado del centro.') },
  { id: 'stack', name: t('Doble piso'), text: t('Gana con un toque y deja una moneda en reposo encima de la otra. Prueba un tiro bajo y suave.') },
  { id: 'first', name: t('¡Ya salió!'), text: t('Gana tu primera moneda.') },
  { id: 'touch', name: t('¡Clin!'), text: t('Toca la moneda rival.') },
  { id: 'far', name: t('Brazo largo'), text: t('Gana desde 3 m o más.') },
  { id: 'side', name: t('De ladito'), text: t('Gana a medio metro o más del centro.') },
  { id: 'tight', name: t('Apenas cabe'), text: t('Gana por una cuarta de 18 a 20 cm.') },
  { id: 'close', name: t('A un pelito'), text: t('Gana sin tocar y a 2 cm o menos.') },
  { id: 'ten', name: t('Dos manos'), text: t('Gana diez monedas.') },
  { id: 'flick', name: t('Buen impulso'), text: t('Gana con el control Deslizar.') },
  { id: 'yard', name: t('Cinco retos'), text: t('Supera los cinco primeros retos de un patio.') },
  { id: 'perfect', name: t('Quince estrellas'), text: t('Consigue tres estrellas en los cinco primeros retos de un patio.') },
  ...RIVALS.map(({ id, name }) => ({ id, name: t`Duelo con ${name}`, text: t`Gánale un duelo a ${name}.` })),
  { id: 'brick', name: t('Por los aires'), text: t('Supera El silbato con un toque tras el ladrillo.') },
];

// A flat disc can balance while its centre is above the lower disc. Allow
// 0.6 mm of solver tolerance around one thickness; reject coins on edge.
function flat({ x, z }) {
  return Math.abs(1 - 2 * (x * x + z * z)) > 0.99;
}
export function stacked(a, b) {
  return !!(a && b && flat(a.q) && flat(b.q) &&
    Math.abs(Math.abs(a.p.y - b.p.y) - 2 * COIN.half) <= 0.0006 &&
    Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z) <= COIN.radius);
}

export function earned(owned, event) {
  const { type, kind, gap, from, control, counts, rival, progress = {} } = event;
  const ids = [];
  if (type === 'records') {
    const church = LEVELS.filter(l => l.yard === 'iglesia' && progress[l.id]).length;
    const totals = { ...counts, church, purchases: event.purchases, worn: event.worn, streak: event.streak, days: event.daily?.best, stars: totalStars(progress) };
    for (const { id, key, goal } of records) if (totals[key] >= goal) ids.push(id);
  }
  if (type === 'throw' && (kind === 'cuarta' || kind === 'touch')) {
    ids.push('first');
    if (from?.z >= 3.8 - 1e-9) ids.push('distance');
    if (Math.abs(from?.x) >= 1.5 - 1e-9) ids.push('corner');
    if (event.shot?.peak >= 2) ids.push('tower');
    if (event.shot?.speed >= 8 - 1e-9) ids.push('power');
    if (kind === 'touch' && event.shot?.stopped && stacked(event.coin, event.other)) ids.push('stack');
    if (kind === 'touch') ids.push('touch');
    else if (gap >= 0.18 && gap <= 0.2 + 1e-9) ids.push('tight');
    else if (gap >= 0 && gap <= 0.02) ids.push('close');
    const extra = from ? bonuses(from, event.target?.p ?? {}) : [];
    if (extra.includes('distancia')) ids.push('far');
    if (extra.includes('costado')) ids.push('side');
    if (control === 'flick') ids.push('flick');
    if (counts?.wins >= 10) ids.push('ten');
  }
  if (type === 'level') {
    const completed = Object.keys(YARDS).map(yard =>
      LEVELS.filter(l => l.yard === yard).slice(0, 5).map(l => progress[l.id] || 0));
    if (completed.some(stars => stars.every(n => n > 0))) ids.push('yard');
    if (completed.some(stars => stars.every(n => n === 3))) ids.push('perfect');
    if (progress['estacion-4']) ids.push('brick');
  }
  if (type === 'duel' && RIVALS.some(r => r.id === rival)) ids.push(rival);
  return ids.filter(id => !owned.includes(id));
}
