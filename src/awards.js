import { LEVELS, totalStars } from './levels.js';
import { RIVALS } from './rival.js';
import { YARDS } from './yards.js';
import { COIN, bonuses } from './shot.js';

const records = [
  ['quarter', 'Alcancía', 'Gana 25 monedas.', 'wins', 25],
  ['century', 'Centenario', 'Gana 100 monedas.', 'wins', 100],
  ['bell', 'Campana', 'Consigue 5 toques.', 'touches', 5],
  ['chime', 'Repique', 'Consigue 25 toques.', 'touches', 25],
  ['concert', 'Concierto', 'Consigue 50 toques.', 'touches', 50],
  ['trio', 'Triplete', 'Gana 3 duelos contra rivales del juego.', 'duels', 3],
  ['champion', 'Campeonato', 'Gana 10 duelos contra rivales del juego.', 'duels', 10],
  ['spark', 'Mecha', 'Gana 5 monedas en una racha.', 'streak', 5],
  ['flame', 'Llama', 'Gana 10 monedas en una racha.', 'streak', 10],
  ['blaze', 'Hoguera', 'Gana 15 monedas en una racha.', 'streak', 15],
  ['today', 'Al día', 'Supera el reto del día.', 'days', 1],
  ['habit', 'Constancia', 'Supera el reto del día 3 días seguidos.', 'days', 3],
  ['sky', 'Cielo abierto', 'Consigue 45 estrellas en Retos.', 'stars', 45],
  ['galaxy', 'Galaxia', 'Consigue 105 estrellas en Retos.', 'stars', 105],
  ['inferno', 'Incendio', 'Gana 20 monedas en una racha.', 'streak', 20],
  ['legend', 'Leyenda', 'Gana 25 monedas en una racha.', 'streak', 25],
  ['vault', 'Bóveda', 'Gana 250 monedas.', 'wins', 250],
  ['resonance', 'Sinfonía', 'Consigue 100 toques.', 'touches', 100],
  ['collector', 'Coleccionista', 'Compra 10 diseños con estrellas.', 'purchases', 10],
  ['outfit', 'De estreno', 'Usa a la vez una moneda distinta de La Cuarta, una estela y unas huellas.', 'worn', 3],
  ['bells', 'En voz baja', 'Supera un reto de Iglesia.', 'church', 1],
  ['choir', 'Coro', 'Supera los 9 retos de Iglesia.', 'church', 9],
  ['universe', 'Universo', 'Consigue 162 estrellas en Retos.', 'stars', 162],
].map(([id, name, text, key, goal]) => ({ id, name, text, key, goal }));

export const AWARDS = [
  ...records,
  { id: 'distance', name: 'De punta a punta', text: 'Gana desde 3,8 m o más de la pared.' },
  { id: 'tower', name: 'Por las nubes', text: 'Gana con un tiro que alcance 2 m de altura.' },
  { id: 'power', name: 'Cañonazo', text: 'Gana con un tiro muy fuerte: 8 metros por segundo o más.' },
  { id: 'corner', name: 'Desde la esquina', text: 'Gana desde 1,5 m o más a un lado del centro.' },
  { id: 'stack', name: 'Doble piso', text: 'Gana con un toque y deja una moneda en reposo encima de la otra. Prueba un tiro bajo y suave.' },
  { id: 'first', name: '¡Ya salió!', text: 'Gana tu primera moneda.' },
  { id: 'touch', name: '¡Clin!', text: 'Toca la moneda rival.' },
  { id: 'far', name: 'Brazo largo', text: 'Gana desde 3 m o más.' },
  { id: 'side', name: 'De ladito', text: 'Gana a medio metro o más del centro.' },
  { id: 'tight', name: 'Apenas cabe', text: 'Gana por una cuarta de 18 a 20 cm.' },
  { id: 'close', name: 'A un pelito', text: 'Gana sin tocar y a 2 cm o menos.' },
  { id: 'ten', name: 'Dos manos', text: 'Gana diez monedas.' },
  { id: 'flick', name: 'Buen impulso', text: 'Gana con el control Deslizar.' },
  { id: 'yard', name: 'Cinco retos', text: 'Supera los cinco primeros retos de un patio.' },
  { id: 'perfect', name: 'Quince estrellas', text: 'Consigue tres estrellas en los cinco primeros retos de un patio.' },
  ...RIVALS.map(({ id, name }) => ({ id, name: 'Duelo con ' + name, text: 'Gánale un duelo a ' + name + '.' })),
  { id: 'brick', name: 'Por los aires', text: 'Supera El silbato con un toque tras el ladrillo.' },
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
