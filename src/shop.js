import { t } from './i18n.js';
import { AWARDS } from './awards.js';
import { totalStars } from './levels.js';

function series(type, group, items) {
  return items.map(([id, name, price, text]) => ({ id, name, price, text, type, group, groupId: items[0][0] }));
}

// Stable order for the original wardrobe in saved games.
const classic = 'luna pez rayo gato estrella ancla violeta rosa arena sandalias hielo brasa menta apodo olas sierra brote alas sandia corazon chispa balon minino guitarra taza pico helado hongo puravida tuanis'.split(' ');

/** The designs that say «Nuevo» until the player looks at them. With the next batch, put its ids here instead. */
export const FRESH = ['pixeles'];
export const isNew = (item, prefs) => FRESH.includes(item.id) && !prefs.seen.includes(item.id);

export const SHOP = [
  { id: 'apodo', type: 'graffiti', groupId: 'play', group: t('Se ganan jugando'), name: t('Tu apodo'), price: 0,
    text: t('Elige tu apodo en Ranking.'), need: { type: 'nickname', goal: 1 } },
  ...series('coin', t('Clásicas'), [['luna',t('Media luna'),4], ['pez',t('Pez'),2], ['rayo',t('Relámpago'),2], ['gato',t('Gato lunar'),2], ['ancla',t('Ancla'),2]]),
  ...series('coin', t('Navidad'), [['abeto',t('Pino'),1], ['regalo',t('Regalo'),2], ['cascabel',t('Cascabel'),2], ['baston',t('Bastón'),1], ['estrella',t('Lucero'),2]]),
  ...series('coin', t('Juegos'), [['mando',t('Pico'),1], ['espada',t('Gelatino'),1], ['gema',t('Auto'),1], ['invasor',t('Fútbol'),1], ['dado',t('Tubo'),2]]),
  ...series('coin', t('Anime'), [['ninja',t('Bola de energía'),1], ['mecha',t('Armadura alada'),1], ['varita',t('Huevo misterioso'),1], ['shuriken',t('Sombrero de paja'),1], ['abanico',t('Barrilito'),1]]),
  ...series('coin', t('Chistosas'), [['bigote',t('Bigotón'),1], ['lengua',t('¡Bua!'),1], ['ovni',t('Platillo'),1], ['patito',t('Patito'),1], ['banana',t('Cáscara'),1]]),
  ...series('coin', t('Ajedrez'), [['torre',t('Torre'),2], ['pluma',t('Alfil'),2], ['brujula',t('Dama'),2], ['caballo',t('Caballo'),2], ['rey',t('Rey'),2]]),
  ...series('coin', t('Geometría'), [['orbita',t('Círculos'),1], ['gota',t('Rombo'),1], ['cubo',t('Cubo'),1], ['triangulo',t('Triángulo'),1], ['hexagono',t('Hexágono'),1]]),
  ...series('coin', t('Tecnología'), [['audifonos',t('Audífonos'),1], ['senal',t('En línea'),1], ['camara',t('Cámara'),1], ['compu',t('Computadora'),2], ['chip',t('Chip'),2]]),
  ...series('trail', t('Colores'), [['violeta',t('Violeta'),2], ['rosa',t('Pitahaya'),2], ['hielo',t('Hielo'),2], ['brasa',t('Brasa'),2], ['menta',t('Menta'),2]]),
  ...series('trail', t('Destellos'), [['centellas',t('Centellas'),1], ['burbujas',t('Burbujas'),1], ['astros',t('Estrellitas'),1], ['pixeles',t('Píxeles'),1], ['latidos',t('Latidos'),1]]),
  ...series('trail', t('Cintas'), [['duo',t('Amanecer'),1], ['arcoiris',t('Arcoíris'),1], ['cometa',t('Cometa'),1], ['trenza',t('Trenza'),1], ['pulso',t('Pulso'),1]]),
  ...series('trail', t('Navidad'), [['nieve',t('Nevada'),1], ['pinitos',t('Pinitos'),1], ['campanas',t('Campanas'),1], ['lazos',t('Lazos'),1], ['calcetines',t('Calcetines'),1]]),
  ...series('trail', t('Anime y tele'), [['aura',t('Ráfaga'),1], ['alitas',t('Alitas'),1], ['papel',t('Bola de papel'),1], ['hojitas',t('Hojitas'),1], ['olaje',t('Oleaje'),1]]),
  ...series('trail', t('Juegos'), [['picos',t('Piquetas'),1], ['pociones',t('Pociones'),1], ['derrape',t('Derrape'),1], ['redes',t('Redes'),1], ['ladrillos',t('Ladrillos'),1]]),
  ...series('trail', t('Geometría'), [['triada',t('Tríada'),1], ['aros',t('Aros'),1], ['espiral',t('Espiral'),1], ['panel',t('Panal'),1], ['zigzag',t('Zigzag'),1]]),
  ...series('trail', t('Tecnología'), [['cursores',t('Cursores'),1], ['nubeweb',t('La nube'),1], ['cables',t('Cables'),1], ['binario',t('Binario'),1], ['correo',t('Cartas'),1]]),
  ...series('graffiti', t('Pared'), [['olas',t('Olas'),2], ['sierra',t('Cumbres'),2], ['brote',t('Brote'),2], ['alas',t('Alas'),2], ['chispa',t('Chispa'),2]]),
  ...series('graffiti', t('Antojos'), [['sandia',t('Sandía'),2], ['taza',t('Café'),2], ['helado',t('Helado'),2], ['pizza',t('Pizza'),1], ['dona',t('Dona'),1]]),
  ...series('graffiti', t('Amigos'), [['minino',t('Minino'),2], ['pico',t('Pico de tucán'),2], ['hongo',t('Honguito'),2], ['rana',t('Ranita'),1], ['oso',t('Osito'),1]]),
  ...series('graffiti', t('De aquí'), [['puravida',t('¡Pura vida!'),2], ['tuanis',t('¡Tuanis!'),2], ['balon',t('Balón'),2], ['guitarra',t('Guitarra'),2], ['corazon',t('Corazón'),2]]),
  ...series('graffiti', t('Anime y tele'), [['energia',t('Energía'),1], ['casco',t('Casco alado'),1], ['barril',t('Barril'),1], ['ajolote',t('Ajolote'),1], ['velero',t('Velero'),1]]),
  ...series('graffiti', t('Juegos'), [['bloque',t('Tierra'),1], ['alada',t('Diadema'),1], ['palmar',t('Palmera'),1], ['cancha',t('Cancha'),1], ['tubo',t('Tubería'),1]]),
  ...series('graffiti', t('Geometría'), [['piramide',t('Pirámide'),1], ['mosaico',t('Mosaico'),1], ['prisma',t('Prisma'),1], ['diana',t('Diana'),1], ['tesela',t('Teselas'),1]]),
  ...series('graffiti', t('Tecnología'), [['portatil',t('Portátil'),1], ['wifi',t('Conexión'),1], ['asistente',t('Ayudante'),1], ['movil',t('Celular'),1], ['codigo',t('Código'),1]]),
  ...series('footprint', t('Calzado'), [['botas',t('Botas'),1], ['tacos',t('Tacos'),1], ['tacones',t('Tacones'),1], ['altas',t('Tenis altas'),1], ['zuecos',t('Zuecos'),1]]),
  ...series('footprint', t('Criaturas'), [['patitas',t('Gatito'),1], ['dino',t('Dinosaurio'),1], ['robot',t('Robot'),1], ['pato',t('Pato'),1], ['fantasma',t('Fantasma'),1]]),
  ...series('footprint', t('Playa'), [['arena',t('Pies descalzos'),2], ['sandalias',t('Chancletas'),2], ['aletas',t('Aletas'),1], ['concha',t('Concha'),1], ['tortuga',t('Tortuga'),1]]),
  ...series('footprint', t('Bosque'), [['venado',t('Venado'),1], ['conejo',t('Conejo'),1], ['pajaro',t('Pájaro'),1], ['serpiente',t('Serpiente'),1], ['elefante',t('Elefante'),1]]),
  ...series('footprint', t('Anime y tele'), [['llama',t('Llamas'),1], ['grebas',t('Grebas'),1], ['parches',t('Parches'),1], ['brotitos',t('Semillas'),1], ['mapa',t('Mapa'),1]]),
  ...series('footprint', t('Juegos'), [['bloques',t('Peldaños'),1], ['gelatina',t('Gelatina'),1], ['llantas',t('Llantas'),1], ['cesped',t('Césped'),1], ['resorte',t('Resorte'),1]]),
  ...series('footprint', t('Geometría'), [['conos',t('Conos'),1], ['ovalos',t('Óvalos'),1], ['rombos',t('Rombos'),1], ['trapecio',t('Trapecios'),1], ['cruzados',t('Aspas'),1]]),
  ...series('footprint', t('Tecnología'), [['raton',t('Ratón'),1], ['antenas',t('Antenas'),1], ['circuito',t('Circuito'),1], ['bateria',t('Batería'),1], ['teclas',t('Teclas'),1]]),
  ...series('coin', t('Costa Rica'), [
    ['palmera', t('La Palmera'), 1, t('Medio escudo de oro, desde 1825. Se retiró en 1831: llevaba una palmera sin permiso.')],
    ['arbolito', t('Arbolito'), 1, t('Peseta de plata, hecha entre 1850 y 1875. El peso se usó hasta 1896.')],
    ['colonoro', t('Colón de oro'), 1, t('Las primeras de colón, de 1897. El colón es la moneda del país desde 1896.')],
    ['cinco', t('El Cinco'), 1, t('Hecha entre 1995 y 2016. Dejó de valer el 1 de julio de 2026.')],
    ['provincias', t('Siete provincias'), 1, t('La nueva de 25: hecha en 2023, en circulación desde abril de 2025. Vigente.')],
  ]),
  ...series('trail', t('Costa Rica'), [['mariposas',t('Mariposas'),1], ['libelulas',t('Libélulas'),1], ['notas',t('Notas'),1], ['granos',t('Cafecitos'),1], ['guarias',t('Guarias'),1]]),
  ...series('graffiti', t('Costa Rica'), [['perezoso',t('Perezoso'),1], ['yiguirro',t('Yigüirro'),1], ['chorreador',t('Chorreador'),1], ['esfera',t('Esfera de piedra'),1], ['playa',t('Playa'),1]]),
  ...series('footprint', t('Aventura'), [['astronauta',t('Astronauta'),1], ['patines',t('Patines'),1], ['raquetas',t('Raquetas de nieve'),1], ['vaqueras',t('Vaqueras'),1], ['payaso',t('Payaso'),1]]),
];

export const saveOrder = [...classic.map(id => SHOP.find(i => i.id === id)), ...SHOP.filter(i => !classic.includes(i.id))];

export function balance(prefs) {
  const spent = SHOP.reduce((sum, item) => sum + (prefs.owned?.includes(item.id) ? item.price : 0), 0);
  const rewards = AWARDS.filter(a => prefs.awards?.includes(a.id)).length * 2;
  return Math.max(0, totalStars(prefs.progress ?? {}) + rewards - spent);
}

export function buy(prefs, id) {
  const item = SHOP.find(i => i.id === id);
  if (!item?.price || prefs.owned?.includes(id) || balance(prefs) < item.price) return false;
  prefs.owned = [...(prefs.owned ?? []), id];
  if (item.type !== 'graffiti') prefs[item.type] = id;
  return true;
}
