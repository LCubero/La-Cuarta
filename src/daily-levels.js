import { t } from './i18n.js';
import { placed, starLimits } from './levels.js';
import { brick, pot, crate, bench, bucket, cone, ball, cart } from './obstacles.js';

const point = (x, z) => ({ x, z });

function daily(yard, name, hint, coins, throws, place, obstacles, need = 'cuarta') {
  return { yard, name, hint, ...placed(coins, place), throws, stars: starLimits(coins.length, throws), obstacles, need };
}

export const DAILIES = [
  daily('barrio', t('Dos rondas'), t('Espera a que las dos bolas se aparten.'), [point(-0.15, 0.73)], 5, point(0.4, 3.35), [ball(0, 0.31), ball(-0.28, 1.28)]),
  daily('barrio', t('El caño'), t('Apunta bajo desde la otra acera.'), [point(-0.72, 0.57)], 5, point(1.05, 3.1), [brick(-0.95, 0.34), cone(0.75, 0.72)]),
  daily('barrio', t('Portón azul'), t('Toca las dos junto al portón.'), [point(-0.58, 0.51), point(-0.45, 0.88)], 8, point(-0.55, 3), [pot(-0.9, 0.4), crate(-0.1, 0.61)], 'touch'),
  daily('barrio', t('Las esquinas'), t('Cruza hasta la esquina más lejana primero.'), [point(0.95, 0.92), point(-0.95, 0.57)], 6, point(-0.75, 3.65), [cone(0, 1.05), brick(-0.35, 0.55)]),
  daily('barrio', t('La soda'), t('Busca el espacio a la par del banco.'), [point(0.78, 0.73), point(0.82, 0.4)], 6, point(0.86, 1.88), [bench(0, 0.4), ball(-0.3, 1.15)]),
  daily('barrio', t('El atajo'), t('Desde tan cerca, jala con suavidad.'), [point(-0.35, 0.52), point(0, 0.84), point(0.35, 0.55)], 7, point(0, 1.62), [pot(-0.69, 0.44), bucket(0.69, 0.44)]),
  daily('barrio', t('El mandado'), t('Toca la de la izquierda cuando pase el carrito.'), [point(-0.51, 0.69)], 7, point(-0.51, 2.65), [cart(-0.25, 0.32), cone(0.61, 0.84)], 'touch'),
  daily('barrio', t('Calle ancha'), t('Cambia de acera después de cada tiro.'), [point(-1.08, 0.62), point(1.08, 0.68), point(-0.85, 0.89)], 7, null, [bench(0, 0.43), cart(0, 1.36)]),
  daily('barrio', t('La huerta'), t('Apunta entre la maceta y el balde.'), [point(0.28, 0.76)], 5, point(-0.97, 3.56), [pot(-0.21, 0.42), bucket(0.65, 0.42)]),
  daily('barrio', t('La tanda'), t('Toca primero la más cercana a la pared.'), [point(0.64, 0.42), point(-0.64, 0.6)], 8, null, [ball(0, 0.98), brick(0, 0.43)], 'touch'),

  daily('escuela', t('El timbre'), t('Calcula el paso de la bola desde el fondo.'), [point(0.22, 0.8)], 5, point(-0.4, 3.8), [ball(0.15, 0.33), cone(0.78, 0.74)]),
  daily('escuela', t('La pizarra'), t('Toca las dos contra el borde izquierdo.'), [point(-0.9, 0.46), point(-0.88, 0.76)], 8, point(-0.9, 2.3), [cone(-0.54, 0.42), bench(0.28, 0.61)], 'touch'),
  daily('escuela', t('Las filas'), t('Pasa de una fila a otra sin rozar los conos.'), [point(-0.52, 0.62), point(0.54, 0.89), point(0.48, 0.4)], 7, point(0.04, 3.3), [cone(0, 0.42), cone(0, 0.83)]),
  daily('escuela', t('El examen'), t('Prueba un rebote alto sobre el ladrillo.'), [point(0, 0.92)], 5, point(0.15, 3), [brick(0, 0.32), pot(0.44, 0.53)]),
  daily('escuela', t('El trompo'), t('Toca la del centro entre las dos bolas.'), [point(0, 0.61)], 7, point(0, 2.6), [ball(-0.26, 0.28), ball(0.26, 1.1)], 'touch'),
  daily('escuela', t('La merienda'), t('Bordea el banco por la derecha.'), [point(0.93, 0.58), point(0.74, 0.96)], 6, point(1.18, 3.47), [bench(0, 0.53), bucket(1.3, 0.45)]),
  daily('escuela', t('La ronda'), t('Empieza por la del fondo y vuelve al centro.'), [point(-0.71, 0.38), point(0.71, 0.7), point(0, 0.78)], 7, null, [ball(0, 1.19), pot(0.37, 0.34)]),
  daily('escuela', t('El dictado'), t('Haz dos toques desde la misma huella.'), [point(0.3, 0.5), point(0.34, 0.78)], 8, point(0.32, 2.92), [crate(-0.08, 0.48), cone(0.72, 0.58)], 'touch'),
  daily('escuela', t('La salida al patio'), t('Cruza entre las bolas desde la esquina.'), [point(0.45, 0.76), point(-0.43, 0.82)], 6, point(0.92, 3.49), [ball(-0.23, 0.36), ball(0.29, 1.27)]),
  daily('escuela', t('El aro'), t('Lanza en diagonal hacia el balde.'), [point(-0.65, 0.64)], 5, point(0.81, 2.86), [bucket(-0.97, 0.57), brick(0.48, 0.65)]),

  daily('pulperia', t('El diario'), t('Deja que pase el carrito antes de cruzar.'), [point(-0.33, 0.83), point(0.57, 0.75)], 6, point(0.64, 3.65), [cart(-0.12, 0.36), ball(0.21, 1.26)]),
  daily('pulperia', t('El menudo'), t('Toca la moneda a la par del cajón.'), [point(0.73, 0.55)], 7, point(0.73, 1.78), [crate(0.34, 0.48), bucket(1.1, 0.62)], 'touch'),
  daily('pulperia', t('Tres panes'), t('Ve de izquierda a derecha detrás de la bola.'), [point(-0.55, 0.68), point(0, 0.81), point(0.55, 0.89)], 7, point(0, 3.1), [ball(-0.09, 0.34), crate(0.99, 0.43)]),
  daily('pulperia', t('El pedido'), t('Cruza desde el extremo derecho del mostrador.'), [point(-0.85, 0.72)], 5, point(1.26, 3.79), [bench(0.44, 0.54)]),
  daily('pulperia', t('Dos carritos'), t('Busca un claro entre los dos carritos.'), [point(0.12, 0.8)], 5, point(0.12, 2.8), [cart(-0.36, 0.36), cart(0.36, 1.25)]),
  daily('pulperia', t('La romana'), t('Equilibra los dos tiros a los lados del cajón.'), [point(-0.48, 0.56), point(0.48, 0.59)], 8, null, [crate(0, 0.49), ball(-0.14, 1.02)], 'touch'),
  daily('pulperia', t('Los confites'), t('Empieza por la de la derecha del balde.'), [point(0.62, 0.48), point(-0.24, 0.78), point(-0.34, 0.43)], 7, point(0.32, 2.9), [bucket(0.2, 0.43), pot(0.99, 0.54)]),
  daily('pulperia', t('La ñapa'), t('Toca la del rincón sin pegar en la maceta.'), [point(-1.05, 0.65)], 7, point(-1.05, 3.5), [pot(-0.72, 0.43), cart(0.15, 1.08)], 'touch'),
  daily('pulperia', t('La entrega'), t('Pasa por la izquierda del carrito.'), [point(-0.9, 0.56), point(-0.58, 0.84)], 6, point(-1.15, 2.05), [cart(0.25, 0.37), crate(-1.28, 0.46)]),
  daily('pulperia', t('El recibo'), t('Desde el fondo, apunta al lado del cono.'), [point(0.4, 0.66)], 5, point(0, 3.9), [cone(0, 0.52), ball(0.2, 1.15)]),

  daily('estacion', t('Vía libre'), t('Espera a que se despejen las dos vías.'), [point(-0.22, 0.76)], 5, point(-0.22, 3.27), [cart(0.2, 0.32), ball(-0.3, 1.21)]),
  daily('estacion', t('El expreso'), t('Toca la moneda con un tiro corto.'), [point(0.5, 0.48)], 7, point(0.5, 1.7), [cone(0.14, 0.34), crate(0.93, 0.45)], 'touch'),
  daily('estacion', t('La maleta'), t('Cruza por detrás del equipaje.'), [point(-0.86, 0.58), point(0.84, 0.82)], 6, point(0.45, 3.7), [crate(0, 0.47), pot(0.05, 0.93)]),
  daily('estacion', t('Dos paradas'), t('Toca las dos por la derecha del banco.'), [point(0.75, 0.44), point(0.85, 0.68)], 8, null, [bench(0, 0.49), bucket(1.25, 0.45)], 'touch'),
  daily('estacion', t('El vagón'), t('Sigue el paso del carrito de punta a punta.'), [point(-0.68, 0.77), point(0, 0.84), point(0.68, 0.91)], 7, null, [cart(0.24, 0.36), brick(-1.05, 0.5)]),
  daily('estacion', t('El andén vacío'), t('Apunta en diagonal desde la primera fila.'), [point(0.6, 0.59)], 5, point(-0.52, 1.94), [cone(1.06, 0.42), pot(-0.72, 0.48)]),
  daily('estacion', t('La boletería'), t('Pasa entre el cajón y el cono desde lejos.'), [point(-0.22, 0.65), point(-0.12, 0.91)], 6, point(-0.83, 3.71), [crate(-0.69, 0.54), cone(0.26, 0.42)]),
  daily('estacion', t('La campana'), t('Toca la moneda cuando se abra el paso.'), [point(0, 0.6)], 7, point(0, 2.74), [ball(0.26, 0.28), cart(-0.38, 1.17)], 'touch'),
  daily('estacion', t('El regreso'), t('Vuelve al lado izquierdo para el tercer tiro.'), [point(-0.92, 0.44), point(0.8, 0.65), point(-0.74, 0.83)], 7, point(-0.45, 3.35), [bench(0, 0.48)]),
  daily('estacion', t('Las agujas'), t('Calcula dos rebotes al lado de la bola.'), [point(0.36, 0.72), point(-0.56, 0.8)], 6, point(0.78, 3.08), [ball(0, 0.34), crate(-1.1, 0.56)]),

  daily('playa', t('La marea'), t('Lanza cuando las bolas dejen libre la arena.'), [point(0, 0.68)], 5, point(0, 3.39), [ball(-0.24, 0.28), ball(0.35, 1.1)]),
  daily('playa', t('El cangrejo'), t('Avanza de lado entre los baldes.'), [point(-0.39, 0.55), point(0.38, 0.63)], 6, point(-0.72, 3.1), [bucket(-0.83, 0.4), bucket(0.79, 0.49)]),
  daily('playa', t('La espuma'), t('Toca la moneda con poca fuerza desde cerca.'), [point(-0.54, 0.47)], 7, point(-0.54, 1.92), [bucket(-0.13, 0.38), ball(0, 0.92)], 'touch'),
  daily('playa', t('El muelle'), t('Sal del extremo del muelle hacia la izquierda.'), [point(-0.66, 0.69)], 5, point(1.1, 3.48), [bench(0.54, 0.6)]),
  daily('playa', t('La panga'), t('Cruza dos veces por delante de la bola.'), [point(0.65, 0.43), point(-0.58, 0.55), point(0.48, 0.78)], 7, point(0.2, 3.13), [ball(0, 1.26), cone(-1.04, 0.42)]),
  daily('playa', t('La hielera'), t('Toca las dos a la par de la hielera.'), [point(0.72, 0.45), point(0.75, 0.68)], 8, point(0.74, 2.68), [crate(0.3, 0.46), bucket(1.12, 0.43)], 'touch'),
  daily('playa', t('El fortín'), t('Rodea las torres y termina en el centro.'), [point(-0.85, 0.49), point(0.85, 0.58), point(0, 0.78)], 7, null, [bucket(-0.43, 0.42), bucket(0.43, 0.42), ball(0, 1.19)]),
  daily('playa', t('La poza'), t('Apunta bajo entre los dos conos.'), [point(0.18, 0.53)], 5, point(0.78, 2.18), [cone(-0.18, 0.4), cone(0.68, 0.43)]),
  daily('playa', t('La sombrilla'), t('Desde la sombra, toca la del lado izquierdo.'), [point(-0.8, 0.55)], 7, point(-0.8, 3.26), [bench(0, 0.63), ball(0.19, 1.12)], 'touch'),
  daily('playa', t('Las palmeras'), t('Tira desde lejos y cambia de lado.'), [point(0.5, 0.77), point(-0.6, 0.53)], 6, point(-0.13, 3.76), [pot(-0.96, 0.46), pot(0.97, 0.58), ball(0, 1.27)]),

  daily('iglesia', t('Las gradas'), t('Busca la cuarta detrás del primer escalón.'), [point(0, 0.86)], 5, point(0, 3.54), [brick(0, 0.33), pot(-0.46, 0.46)]),
  daily('iglesia', t('El jardín alto'), t('Toca las dos entre las flores.'), [point(-0.53, 0.54), point(0.53, 0.79)], 8, null, [pot(0, 0.49), pot(-0.91, 0.58), pot(0.91, 0.42)], 'touch'),
  daily('iglesia', t('El rosario'), t('Sigue las tres monedas en diagonal.'), [point(-0.6, 0.41), point(0, 0.64), point(0.6, 0.89)], 7, point(-0.1, 3.24), [ball(0, 1.35), bucket(0.98, 0.41)]),
  daily('iglesia', t('El portal'), t('Deja pasar el carrito frente al portal.'), [point(0.32, 0.84)], 5, point(-0.66, 3.41), [cart(0.18, 0.37), pot(-0.78, 0.8)]),
  daily('iglesia', t('El bautizo'), t('Toca la moneda a la derecha del balde.'), [point(0.65, 0.53)], 7, point(0.65, 1.96), [bucket(0.2, 0.4), pot(1.02, 0.48)], 'touch'),
  daily('iglesia', t('La plaza'), t('Cruza la plaza entre las dos bolas.'), [point(-0.58, 0.72), point(0.52, 0.82)], 6, point(0, 3.2), [ball(-0.25, 0.32), ball(0.25, 1.28)]),
  daily('iglesia', t('El coro alto'), t('Ajusta la fuerza desde la última banca.'), [point(-0.9, 0.62), point(-0.78, 0.95)], 6, point(-1.19, 3.82), [bench(0, 0.51), pot(-1.35, 0.42)]),
  daily('iglesia', t('La procesión'), t('Toca cada moneda después de que pase la bola.'), [point(0, 0.66), point(0.62, 0.79), point(-0.62, 0.54)], 9, null, [ball(-0.15, 1.04), pot(0.31, 0.39)], 'touch'),
  daily('iglesia', t('Las velas'), t('Apunta entre las macetas desde la derecha.'), [point(-0.27, 0.66)], 5, point(1.09, 3.15), [pot(-0.69, 0.47), pot(0.27, 0.41)]),
  daily('iglesia', t('La despedida'), t('Toca la última al otro lado del carrito.'), [point(-0.38, 0.75), point(0.35, 0.81)], 8, null, [cart(0.11, 0.35), ball(-0.24, 1.26)], 'touch'),
];
