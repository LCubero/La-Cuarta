import { t } from './i18n.js';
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

const pullHints = new Set(['barrio-1', 'barrio-2', 'barrio-3', 'escuela-3', 'pulperia-1', 'estacion-5', 'estacion-6', 'playa-3', 'playa-6', 'iglesia-3']);

function level(id, name, hint, coins, throws, place = null, obstacles = [], need = 'cuarta') {
  const stars = starLimits(coins.length, throws);
  ({ coins, place } = placed(coins, place));
  return { id, yard: id.split('-')[0], name, hint, pullHint: pullHints.has(id), coins, throws, stars, place, obstacles, need };
}

export const LEVELS = [
  level('barrio-1', t('De frente'), t('Jala la moneda hacia abajo y suelta.'), [point(0, 0.4)], 6),
  level('barrio-2', t('En la acera'), t('Jala un poquito más que antes.'), [point(0, 0.48)], 6),
  level('barrio-3', t('A un lado'), t('Jala y suelta: el punto de la pared ya señala la dirección.'), [point(-0.5, 0.5)], 6, point(0, 2.5)),
  level('barrio-4', t('De esquina'), t('Desde aquí, apunta un poco a la derecha.'), [point(0.2, 0.75)], 5, point(-0.65, 2.5)),
  level('barrio-5', t('Ida y vuelta'), t('Primero a la izquierda, luego a la derecha.'), [point(-0.4, 0.45), point(0.4, 0.6)], 9, point(0, 2.5)),
  level('barrio-6', t('El balde'), t('Pasa por encima del balde.'), [point(0, 0.85)], 6, null, [bucket(0, 0.35)]),
  level('barrio-7', t('Entre conos'), t('Busca el centro entre los conos.'), [point(0, 0.65)], 5, null, [cone(-0.32, 0.45), cone(0.32, 0.45)]),
  level('barrio-8', t('La cuesta'), t('Tira desde el fondo por encima del ladrillo.'), [point(0, 1.15)], 5, point(0, 3.7), [brick(0, 0.52)]),
  level('barrio-9', t('Callejón'), t('Cambia de lado sin pegar en los conos.'), [point(-0.45, 0.54), point(0.45, 0.88)], 6, point(0, 3), [cone(0, 0.46), cone(-0.85, 0.46), cone(0.85, 0.46)]),
  level('barrio-10', t('Penal'), t('Toca la moneda cuando pase la bola.'), [point(0, 0.78)], 7, point(0, 3.1), [ball(0, 0.35)], 'touch'),
  level('barrio-11', t('Dos portones'), t('Cruza desde la izquierda entre las macetas.'), [point(0.55, 0.8), point(-0.5, 0.65)], 6, point(-0.6, 3.15), [pot(0, 0.5), pot(0.9, 0.5), pot(-0.9, 0.5)]),
  level('barrio-12', t('La vuelta'), t('Ve de acera a acera y cierra detrás del ladrillo.'), [point(-0.7, 0.62), point(0.7, 0.9), point(0, 0.95)], 7, point(0, 2.9), [brick(0, 0.37), ball(0, 1.35)]),

  level('escuela-1', t('Recreo'), t('En mosaico la moneda resbala más.'), [point(0, 0.9)], 4),
  level('escuela-2', t('Desde la fila'), t('Desde el fondo, prueba con más fuerza.'), [point(0.75, 1.15)], 5, point(0.75, 3.5)),
  level('escuela-3', t('El ladrillo'), t('Pasa por encima con una marca más alta.'), [point(0, 1.25)], 5, null, [brick(0, 0.36)]),
  level('escuela-4', t('Las parejas'), t('Una a cada lado del banco.'), [point(-0.8, 0.8), point(0.85, 1)], 6, null, [bench(0, 0.65)]),
  level('escuela-5', t('¡Timbre!'), t('Toca la moneda con el rebote.'), [point(0, 0.55)], 8, null, [], 'touch'),
  level('escuela-6', t('A los lados'), t('Una moneda a cada lado del balde.'), [point(-0.38, 0.65), point(0.38, 0.9)], 6, null, [bucket(0, 0.48)]),
  level('escuela-7', t('La mejenga'), t('La bola no para. Pasa por encima.'), [point(0, 0.75)], 5, null, [ball(0, 0.32)]),
  level('escuela-8', t('Pase largo'), t('Espera a que pase la bola y toca la moneda.'), [point(0, 0.7)], 7, point(0, 3.2), [ball(0, 0.35)], 'touch'),
  level('escuela-9', t('Rayuela'), t('Salta los ladrillos y vuelve al centro.'), [point(-0.55, 1.1), point(0.55, 0.85), point(0, 0.32)], 7, point(0, 2.8), [brick(-0.55, 0.4), brick(0.55, 0.4)]),
  level('escuela-10', t('Entre clases'), t('Espera un claro y toca las dos.'), [point(-0.42, 0.64), point(0.42, 0.8)], 8, null, [ball(0, 0.3)], 'touch'),
  level('escuela-11', t('El pupitre'), t('Bordea el banco desde la última fila.'), [point(-0.85, 0.95), point(0.85, 0.65), point(0.75, 1.15)], 7, point(0.2, 3.6), [bench(0, 0.42)]),
  level('escuela-12', t('La final'), t('Toca las tres sin pegar en los conos.'), [point(0, 0.42), point(-0.68, 0.8), point(0.68, 0.62)], 9, null, [cone(-0.34, 0.48), cone(0.34, 0.48)], 'touch'),

  level('pulperia-1', t('El vuelto'), t('En madera hay menos rebote. Sube la marca.'), [point(0.6, 0.85)], 4),
  level('pulperia-2', t('Por el pasillo'), t('Busca el paso entre los cajones.'), [point(0, 0.85)], 3, point(-0.55, 3), [crate(-0.5, 0.58), crate(0.5, 0.58)]),
  level('pulperia-3', t('Dos panes'), t('Varía la fuerza para la segunda moneda.'), [point(-0.45, 0.42), point(-0.45, 1.05)], 7),
  level('pulperia-4', t('Al mostrador'), t('Toca la moneda desde el costado.'), [point(0.5, 0.5)], 6, point(0.5, 3), [], 'touch'),
  level('pulperia-5', t('Los mandados'), t('Tres monedas alrededor del cajón.'), [point(-0.65, 0.55), point(0.55, 0.85), point(0, 0.36)], 7, null, [crate(0, 0.98)]),
  level('pulperia-6', t('Paso estrecho'), t('Apunta entre el cono y el balde.'), [point(0, 0.95)], 4, null, [cone(-0.29, 0.52), bucket(0.29, 0.52)]),
  level('pulperia-7', t('Los copos'), t('Suelta cuando el carrito se aparte.'), [point(0, 0.8)], 5, null, [cart(0, 0.4)]),
  level('pulperia-8', t('Dos cajas'), t('Toca la moneda por el hueco entre las cajas.'), [point(-0.3, 0.65)], 6, null, [crate(-0.6, 0.36), crate(0, 0.36)], 'touch'),
  level('pulperia-9', t('Hora pico'), t('Espera al carrito y cruza desde la esquina.'), [point(0.45, 0.8), point(-0.55, 1.1)], 6, point(-0.7, 3), [cart(0, 0.42)]),
  level('pulperia-10', t('La caja'), t('Toca la moneda detrás del carrito.'), [point(0.15, 0.82)], 7, point(0.15, 3.2), [cart(0, 0.37)], 'touch'),
  level('pulperia-11', t('A domicilio'), t('Sal de la derecha y pasa entre los cajones.'), [point(-0.52, 0.84), point(0.52, 0.7), point(0, 1.05)], 7, point(0.65, 3.4), [crate(-0.9, 0.45), crate(0.93, 0.45)]),
  level('pulperia-12', t('La fila'), t('Espera tu turno y toca las dos junto al cajón.'), [point(-0.48, 0.68), point(0.48, 0.85)], 8, null, [crate(0, 0.47), cart(0, 1.25)], 'touch'),

  level('estacion-1', t('El andén'), t('En cemento áspero, tira con decisión.'), [point(-0.6, 1.1)], 4),
  level('estacion-2', t('El equipaje'), t('Desde este lado, evita el cajón.'), [point(0.35, 0.78)], 4, point(-0.85, 3.5), [crate(-0.3, 0.6)]),
  level('estacion-3', t('Dos vías'), t('Dos monedas lejos, una a cada lado.'), [point(-0.78, 1.1), point(0.78, 1.2)], 5, null, [bench(0, 0.55)]),
  level('estacion-4', t('El silbato'), t('Pasa el ladrillo y toca la moneda.'), [point(0, 0.68)], 12, null, [brick(0, 0.28)], 'touch'),
  level('estacion-5', t('Último tren'), t('Desde la línea, cambia de marca para cada moneda.'), [point(-0.62, 0.75), point(0, 1.05), point(0.65, 0.95)], 12, point(0, 3), [crate(-0.3, 0.55), crate(0.3, 0.55)]),
  level('estacion-6', t('Vía cerrada'), t('Sube la marca para salvar el cono.'), [point(0, 1.1)], 6, null, [cone(0, 0.36)]),
  level('estacion-7', t('Cruce doble'), t('Deja pasar el carrito antes de cada tiro.'), [point(-0.3, 0.8), point(0.3, 0.95)], 7, null, [cart(0, 0.4)]),
  level('estacion-8', t('Transbordo'), t('Pasa sobre el banco desde el otro lado.'), [point(0.25, 1.15)], 5, point(-0.65, 3), [bench(0, 0.42)]),
  level('estacion-9', t('En punto'), t('Toca las dos sin rozar el equipaje.'), [point(-0.35, 0.55), point(0.35, 0.75)], 9, null, [crate(0, 0.5)], 'touch'),
  level('estacion-10', t('Dos rieles'), t('Toca los dos extremos desde el centro.'), [point(-0.6, 0.55), point(0.6, 0.7)], 8, point(0, 2.8), [cone(0, 0.45)], 'touch'),
  level('estacion-11', t('El cruce'), t('Pasa el carrito y cambia de andén dos veces.'), [point(0.6, 0.9), point(-0.58, 0.75), point(0.3, 1.1)], 7, point(-0.35, 3.3), [cart(0, 0.36)]),
  level('estacion-12', t('Tres boletos'), t('Toca primero la del centro entre las maletas.'), [point(0, 0.55), point(0.78, 0.78), point(-0.78, 0.66)], 9, null, [crate(-0.39, 0.42), crate(0.39, 0.42)], 'touch'),

  level('playa-1', t('El malecón'), t('La arena frena la moneda antes.'), [point(0, 0.7)], 4),
  level('playa-2', t('Marea baja'), t('Desde la orilla, apunta hacia el otro lado.'), [point(0.45, 0.95)], 7, point(-0.7, 3)),
  level('playa-3', t('El castillo'), t('Sube la marca para pasar los dos baldes.'), [point(0, 1)], 5, null, [bucket(-0.17, 0.42), bucket(0.17, 0.42)]),
  level('playa-4', t('Las boyas'), t('Una moneda a cada lado de los conos.'), [point(-0.6, 0.6), point(0.6, 0.9)], 8, null, [cone(-0.2, 0.55), cone(0.2, 0.55)]),
  level('playa-5', t('La concha'), t('Hay que tocarla: busca el rebote justo.'), [point(0.3, 0.6)], 6, null, [], 'touch'),
  level('playa-6', t('Bola de playa'), t('La bola va y viene. Sube la marca y pasa por encima.'), [point(-0.35, 0.8), point(0.35, 0.95)], 9, null, [ball(0, 0.36)]),
  level('playa-7', t('Atardecer'), t('Tres monedas y un carrito: espera el momento.'), [point(-0.6, 0.85), point(0, 1.05), point(0.6, 0.85)], 11, null, [cart(0, 0.4)]),
  level('playa-8', t('Rompeolas'), t('Salta el balde y toca la moneda.'), [point(0, 0.9)], 8, null, [bucket(0, 0.34)], 'touch'),
  level('playa-9', t('Oleaje'), t('Deja pasar la bola entre los dos baldes.'), [point(0, 0.78), point(0, 1.28)], 6, point(0, 3.6), [ball(0, 0.35), bucket(-0.38, 0.85), bucket(0.38, 0.85)]),
  level('playa-10', t('El saque'), t('Toca la moneda apenas se aparte la bola.'), [point(0, 0.7)], 7, point(0, 2.8), [ball(0, 0.3)], 'touch'),
  level('playa-11', t('El estero'), t('Cruza en diagonal y regresa entre los baldes.'), [point(0.58, 0.84), point(-0.55, 0.66), point(0, 0.95)], 7, point(-0.65, 3.25), [bucket(-0.92, 0.42), bucket(0.9, 0.42)]),
  level('playa-12', t('Las conchas'), t('Toca las dos sin tumbar el balde del centro.'), [point(-0.4, 0.55), point(0.4, 0.7)], 8, null, [bucket(0, 0.4), ball(0, 1.17)], 'touch'),

  level('iglesia-1', t('¡Shhh!'), t('Tira suave, que el piso resbala.'), [point(0, 0.48)], 5),
  level('iglesia-2', t('El atrio'), t('¡Sin correr! Apunta desde la esquina.'), [point(-0.38, 0.85)], 5, point(0.8, 2.7)),
  level('iglesia-3', t('La maceta'), t('¡Cuidado con la maceta! Sube la marca.'), [point(0, 1)], 5, null, [pot(0, 0.42)]),
  level('iglesia-4', t('De puntillas'), t('¡Bajito! Toca la moneda junto a la pared.'), [point(0.6, 0.35)], 6, point(0.6, 3), [], 'touch'),
  level('iglesia-5', t('El jardín'), t('¡No pises las flores! Apunta entre las macetas.'), [point(-0.38, 0.72), point(0.38, 1.12)], 6, point(0, 3), [pot(-0.7, 0.48), pot(0, 0.48), pot(0.7, 0.48)]),
  level('iglesia-6', t('La banca'), t('¡Ojo con la banca! Rodea y luego salta.'), [point(-0.78, 0.58), point(0, 1.28)], 6, null, [bench(0, 0.52)]),
  level('iglesia-7', t('El pasillo'), t('¡En fila! Toca las dos por el mismo hueco.'), [point(0, 0.42), point(0, 1.05)], 8, point(0, 3.4), [pot(-0.24, 0.68), pot(0.24, 0.68)], 'touch'),
  level('iglesia-8', t('Las torres'), t('¡Sin alboroto! Cruza de lado y vuelve por el centro.'), [point(0.76, 0.68), point(-0.76, 0.96), point(0, 1.2)], 6, point(-0.32, 3.5), [pot(-0.38, 0.42), pot(0.38, 0.42)]),
  level('iglesia-9', t('¡Ya a casa!'), t('Toca las tres y guarda las monedas, ¿sí?'), [point(-0.68, 0.52), point(0.68, 0.82), point(0, 1.1)], 9, null, [pot(-0.34, 0.46), pot(0.34, 0.46)], 'touch'),
  level('iglesia-10', t('Las losas'), t('Toca las tres desde el fondo del atrio.'), [point(-0.6, 0.55), point(0, 0.84), point(0.6, 0.7)], 9, point(0, 3.2), [pot(-0.97, 0.48), pot(0.97, 0.48)], 'touch'),
  level('iglesia-11', t('La colecta'), t('Deja pasar el carrito antes de cada toque.'), [point(0.48, 0.76), point(-0.48, 0.92), point(0, 0.8)], 9, null, [cart(0, 0.35)], 'touch'),
  level('iglesia-12', t('La salida'), t('Toca las de afuera y luego la del pasillo.'), [point(0.85, 0.82), point(-0.85, 0.65), point(0, 0.98)], 9, null, [pot(-0.42, 0.5), pot(0.42, 0.5), ball(0, 1.4)], 'touch'),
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
  // Former yard finales still open the next yard.
  const previous = LEVELS[index - 1].yard;
  return level.yard !== previous && (progress[previous + '-5'] > 0 || progress[previous + '-7'] > 0 || progress[previous + '-9'] > 0);
}
export const totalStars = progress => LEVELS.reduce((sum, l) => sum + (progress[l.id] || 0), 0);
