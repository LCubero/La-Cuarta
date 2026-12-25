import { brick, pot, crate, bench, bucket, cone, ball, cart } from './obstacles.js';
import { judge } from './shot.js';

const point = (x, z) => ({ x, z });

// Three stars leave no room for a miss, except when there are three coins to win.
export function starLimits(coins, throws) {
  const spare = coins > 2 ? 1 : 0;
  return [coins + spare, Math.floor((throws + coins) / 2) + spare];
}

// A challenge is always thrown from where it says: one place for all, or in front of each coin.
export function placed(coins, place) {
  if (place) return { coins, place };
  const own = coins.map(c => ({ ...c, from: { x: c.x, z: 2.5 } }));
  return { coins: own, place: own[0].from };
}

function level(id, name, hint, coins, throws, place = null, obstacles = [], need = 'cuarta') {
  const stars = starLimits(coins.length, throws);
  ({ coins, place } = placed(coins, place));
  return { id, yard: id.split('-')[0], name, hint, coins, throws, stars, place, obstacles, need };
}

export const LEVELS = [
  level('barrio-1', 'De frente', 'Jala la moneda hacia abajo y suelta.', [point(0, 0.4)], 6),
  level('barrio-2', 'En la acera', 'Jala un poquito más que antes.', [point(0, 0.48)], 6),
  level('barrio-3', 'A un lado', 'Jala y suelta: el punto de la pared ya señala la dirección.', [point(-0.5, 0.5)], 6, point(0, 2.5)),
  level('barrio-4', 'De esquina', 'Desde aquí, apunta un poco a la derecha.', [point(0.2, 0.75)], 5, point(-0.65, 2.5)),
  level('barrio-5', 'Ida y vuelta', 'Primero a la izquierda, luego a la derecha.', [point(-0.4, 0.45), point(0.4, 0.6)], 9, point(0, 2.5)),
  level('barrio-6', 'El balde', 'Pasa por encima del balde.', [point(0, 0.85)], 6, null, [bucket(0, 0.35)]),
  level('barrio-7', 'Entre conos', 'Busca el centro entre los conos.', [point(0, 0.65)], 5, null, [cone(-0.32, 0.45), cone(0.32, 0.45)]),
  level('barrio-8', 'La cuesta', 'Tira desde el fondo por encima del ladrillo.', [point(0, 1.15)], 5, point(0, 3.7), [brick(0, 0.52)]),
  level('barrio-9', 'Callejón', 'Cambia de lado sin pegar en los conos.', [point(-0.45, 0.54), point(0.45, 0.88)], 6, point(0, 3), [cone(0, 0.46), cone(-0.85, 0.46), cone(0.85, 0.46)]),

  level('escuela-1', 'Recreo', 'En mosaico la moneda resbala más.', [point(0, 0.9)], 4),
  level('escuela-2', 'Desde la fila', 'Desde el fondo, prueba con más fuerza.', [point(0.75, 1.15)], 5, point(0.75, 3.5)),
  level('escuela-3', 'El ladrillo', 'Pasa por encima con una marca más alta.', [point(0, 1.25)], 5, null, [brick(0, 0.36)]),
  level('escuela-4', 'Las parejas', 'Una a cada lado del banco.', [point(-0.8, 0.8), point(0.85, 1)], 6, null, [bench(0, 0.65)]),
  level('escuela-5', '¡Timbre!', 'Toca la moneda con el rebote.', [point(0, 0.55)], 8, null, [], 'touch'),
  level('escuela-6', 'A los lados', 'Una moneda a cada lado del balde.', [point(-0.38, 0.65), point(0.38, 0.9)], 6, null, [bucket(0, 0.48)]),
  level('escuela-7', 'La mejenga', 'La bola no para. Pasa por encima.', [point(0, 0.75)], 5, null, [ball(0, 0.32)]),
  level('escuela-8', 'Pase largo', 'Espera a que pase la bola y toca la moneda.', [point(0, 0.7)], 7, point(0, 3.2), [ball(0, 0.35)], 'touch'),
  level('escuela-9', 'Rayuela', 'Salta los ladrillos y vuelve al centro.', [point(-0.55, 1.1), point(0.55, 0.85), point(0, 0.32)], 7, point(0, 2.8), [brick(-0.55, 0.4), brick(0.55, 0.4)]),

  level('pulperia-1', 'El vuelto', 'En madera hay menos rebote. Sube la marca.', [point(0.6, 0.85)], 4),
  level('pulperia-2', 'Por el pasillo', 'Busca el paso entre los cajones.', [point(0, 0.85)], 3, point(-0.55, 3), [crate(-0.5, 0.58), crate(0.5, 0.58)]),
  level('pulperia-3', 'Dos panes', 'Varía la fuerza para la segunda moneda.', [point(-0.45, 0.42), point(-0.45, 1.05)], 7),
  level('pulperia-4', 'Al mostrador', 'Toca la moneda desde el costado.', [point(0.5, 0.5)], 6, point(0.5, 3), [], 'touch'),
  level('pulperia-5', 'Los mandados', 'Tres monedas alrededor del cajón.', [point(-0.65, 0.55), point(0.55, 0.85), point(0, 0.36)], 7, null, [crate(0, 0.98)]),
  level('pulperia-6', 'Paso estrecho', 'Apunta entre el cono y el balde.', [point(0, 0.95)], 4, null, [cone(-0.29, 0.52), bucket(0.29, 0.52)]),
  level('pulperia-7', 'Los copos', 'Suelta cuando el carrito se aparte.', [point(0, 0.8)], 5, null, [cart(0, 0.4)]),
  level('pulperia-8', 'Dos cajas', 'Toca la moneda por el hueco entre las cajas.', [point(-0.3, 0.65)], 6, null, [crate(-0.6, 0.36), crate(0, 0.36)], 'touch'),
  level('pulperia-9', 'Hora pico', 'Espera al carrito y cruza desde la esquina.', [point(0.45, 0.8), point(-0.55, 1.1)], 6, point(-0.7, 3), [cart(0, 0.42)]),

  level('estacion-1', 'El andén', 'En cemento áspero, tira con decisión.', [point(-0.6, 1.1)], 4),
  level('estacion-2', 'El equipaje', 'Desde este lado, evita el cajón.', [point(0.35, 0.78)], 4, point(-0.85, 3.5), [crate(-0.3, 0.6)]),
  level('estacion-3', 'Dos vías', 'Dos monedas lejos, una a cada lado.', [point(-0.78, 1.1), point(0.78, 1.2)], 5, null, [bench(0, 0.55)]),
  level('estacion-4', 'El silbato', 'Pasa el ladrillo y toca la moneda.', [point(0, 0.68)], 12, null, [brick(0, 0.28)], 'touch'),
  level('estacion-5', 'Último tren', 'Desde la línea, cambia de marca para cada moneda.', [point(-0.62, 0.75), point(0, 1.05), point(0.65, 0.95)], 12, point(0, 3), [crate(-0.3, 0.55), crate(0.3, 0.55)]),
  level('estacion-6', 'Vía cerrada', 'Sube la marca para salvar el cono.', [point(0, 1.1)], 6, null, [cone(0, 0.36)]),
  level('estacion-7', 'Cruce doble', 'Deja pasar el carrito antes de cada tiro.', [point(-0.3, 0.8), point(0.3, 0.95)], 7, null, [cart(0, 0.4)]),
  level('estacion-8', 'Transbordo', 'Pasa sobre el banco desde el otro lado.', [point(0.25, 1.15)], 5, point(-0.65, 3), [bench(0, 0.42)]),
  level('estacion-9', 'En punto', 'Toca las dos sin rozar el equipaje.', [point(-0.35, 0.55), point(0.35, 0.75)], 9, null, [crate(0, 0.5)], 'touch'),

  level('playa-1', 'El malecón', 'La arena frena la moneda antes.', [point(0, 0.7)], 4),
  level('playa-2', 'Marea baja', 'Desde la orilla, apunta hacia el otro lado.', [point(0.45, 0.95)], 7, point(-0.7, 3)),
  level('playa-3', 'El castillo', 'Sube la marca para pasar los dos baldes.', [point(0, 1)], 5, null, [bucket(-0.17, 0.42), bucket(0.17, 0.42)]),
  level('playa-4', 'Las boyas', 'Una moneda a cada lado de los conos.', [point(-0.6, 0.6), point(0.6, 0.9)], 8, null, [cone(-0.2, 0.55), cone(0.2, 0.55)]),
  level('playa-5', 'La concha', 'Hay que tocarla: busca el rebote justo.', [point(0.3, 0.6)], 6, null, [], 'touch'),
  level('playa-6', 'Bola de playa', 'La bola va y viene. Sube la marca y pasa por encima.', [point(-0.35, 0.8), point(0.35, 0.95)], 9, null, [ball(0, 0.36)]),
  level('playa-7', 'Atardecer', 'Tres monedas y un carrito: espera el momento.', [point(-0.6, 0.85), point(0, 1.05), point(0.6, 0.85)], 11, null, [cart(0, 0.4)]),
  level('playa-8', 'Rompeolas', 'Salta el balde y toca la moneda.', [point(0, 0.9)], 8, null, [bucket(0, 0.34)], 'touch'),
  level('playa-9', 'Oleaje', 'Deja pasar la bola entre los dos baldes.', [point(0, 0.78), point(0, 1.28)], 6, point(0, 3.6), [ball(0, 0.35), bucket(-0.38, 0.85), bucket(0.38, 0.85)]),

  level('iglesia-1', '¡Shhh!', 'Tira suave, que el piso resbala.', [point(0, 0.48)], 5),
  level('iglesia-2', 'El atrio', '¡Sin correr! Apunta desde la esquina.', [point(-0.38, 0.85)], 5, point(0.8, 2.7)),
  level('iglesia-3', 'La maceta', '¡Cuidado con la maceta! Sube la marca.', [point(0, 1)], 5, null, [pot(0, 0.42)]),
  level('iglesia-4', 'De puntillas', '¡Bajito! Toca la moneda junto a la pared.', [point(0.6, 0.35)], 6, point(0.6, 3), [], 'touch'),
  level('iglesia-5', 'El jardín', '¡No pises las flores! Apunta entre las macetas.', [point(-0.38, 0.72), point(0.38, 1.12)], 6, point(0, 3), [pot(-0.7, 0.48), pot(0, 0.48), pot(0.7, 0.48)]),
  level('iglesia-6', 'La banca', '¡Ojo con la banca! Rodea y luego salta.', [point(-0.78, 0.58), point(0, 1.28)], 6, null, [bench(0, 0.52)]),
  level('iglesia-7', 'El pasillo', '¡En fila! Toca las dos por el mismo hueco.', [point(0, 0.42), point(0, 1.05)], 8, point(0, 3.4), [pot(-0.24, 0.68), pot(0.24, 0.68)], 'touch'),
  level('iglesia-8', 'Las torres', '¡Sin alboroto! Cruza de lado y vuelve por el centro.', [point(0.76, 0.68), point(-0.76, 0.96), point(0, 1.2)], 6, point(-0.32, 3.5), [pot(-0.38, 0.42), pot(0.38, 0.42)]),
  level('iglesia-9', '¡Ya a casa!', 'Toca las tres y guarda las monedas, ¿sí?', [point(-0.68, 0.52), point(0.68, 0.82), point(0, 1.1)], 9, null, [pot(-0.34, 0.46), pot(0.34, 0.46)], 'touch'),
];

/** Stars still within reach if every coin left is won at once. */
export const reachable = ({ level, coin, used }) =>
  1 + level.stars.filter(limit => used + level.coins.length - coin <= limit).length;

export const startLevel = level => ({ level, coin: 0, used: 0, won: null, stars: 0 });

export function playLevel(run, shot) {
  const kind = judge(shot);
  if (run.won !== null || kind === 'repeat' || kind === 'timeout') return run;
  const { level } = run;
  const used = run.used + 1;
  const coin = run.coin + Number(kind === 'touch' || kind === level.need);
  const won = coin === level.coins.length ? true : used >= level.throws ? false : null;
  const stars = won ? 1 + level.stars.filter(limit => used <= limit).length : 0;
  return { level, coin, used, won, stars };
}

export function isOpen(index, progress) {
  const level = LEVELS[index];
  if (!level) return false;
  if (!index || progress[level.id] > 0 || progress[LEVELS[index - 1].id] > 0) return true;
  // The original fifth challenge also opens the next yard.
  const previous = LEVELS[index - 1].yard;
  return level.yard !== previous && (progress[previous + '-5'] > 0 || progress[previous + '-7'] > 0);
}
export const totalStars = progress => LEVELS.reduce((sum, l) => sum + (progress[l.id] || 0), 0);
