import { AWARDS } from './awards.js';
import { totalStars } from './levels.js';

function series(type, group, items) {
  return items.map(([id, name, price, text]) => ({ id, name, price, text, type, group, fresh: !classic.includes(id) }));
}

// Stable order for the original wardrobe in saved games.
const classic = 'luna pez rayo gato estrella ancla violeta rosa arena sandalias hielo brasa menta apodo olas sierra brote alas sandia corazon chispa balon minino guitarra taza pico helado hongo puravida tuanis'.split(' ');

export const SHOP = [
  { id: 'apodo', type: 'graffiti', group: 'Se ganan jugando', name: 'Tu apodo', price: 0,
    text: 'Elige tu apodo en Ranking.', need: { type: 'nickname', goal: 1 } },
  ...series('coin', 'Clásicas', [['luna','Media luna',4], ['pez','Pez',2], ['rayo','Relámpago',2], ['gato','Gato lunar',2], ['ancla','Ancla',2]]),
  ...series('coin', 'Navidad', [['abeto','Pino',1], ['regalo','Regalo',2], ['cascabel','Cascabel',2], ['baston','Bastón',1], ['estrella','Lucero',2]]),
  ...series('coin', 'Juegos', [['mando','Pico',1], ['espada','Gelatino',1], ['gema','Auto',1], ['invasor','Fútbol',1], ['dado','Tubo',2]]),
  ...series('coin', 'Anime', [['ninja','Bola de energía',1], ['mecha','Armadura alada',1], ['varita','Huevo misterioso',1], ['shuriken','Sombrero de paja',1], ['abanico','Barrilito',1]]),
  ...series('coin', 'Chistosas', [['bigote','Bigotón',1], ['lengua','¡Bua!',1], ['ovni','Platillo',1], ['patito','Patito',1], ['banana','Cáscara',1]]),
  ...series('coin', 'Ajedrez', [['torre','Torre',2], ['pluma','Alfil',2], ['brujula','Dama',2], ['caballo','Caballo',2], ['rey','Rey',2]]),
  ...series('coin', 'Geometría', [['orbita','Círculos',1], ['gota','Rombo',1], ['cubo','Cubo',1], ['triangulo','Triángulo',1], ['hexagono','Hexágono',1]]),
  ...series('coin', 'Tecnología', [['audifonos','Audífonos',1], ['senal','En línea',1], ['camara','Cámara',1], ['compu','Computadora',2], ['chip','Chip',2]]),
  ...series('trail', 'Colores', [['violeta','Violeta',2], ['rosa','Pitahaya',2], ['hielo','Hielo',2], ['brasa','Brasa',2], ['menta','Menta',2]]),
  ...series('trail', 'Destellos', [['centellas','Centellas',1], ['burbujas','Burbujas',1], ['astros','Estrellitas',1], ['pixeles','Píxeles',1], ['latidos','Latidos',1]]),
  ...series('trail', 'Cintas', [['duo','Amanecer',1], ['arcoiris','Arcoíris',1], ['cometa','Cometa',1], ['trenza','Trenza',1], ['pulso','Pulso',1]]),
  ...series('trail', 'Navidad', [['nieve','Nevada',1], ['pinitos','Pinitos',1], ['campanas','Campanas',1], ['lazos','Lazos',1], ['calcetines','Calcetines',1]]),
  ...series('trail', 'Anime y tele', [['aura','Ráfaga',1], ['alitas','Alitas',1], ['papel','Bola de papel',1], ['hojitas','Hojitas',1], ['olaje','Oleaje',1]]),
  ...series('trail', 'Juegos', [['picos','Piquetas',1], ['pociones','Pociones',1], ['derrape','Derrape',1], ['redes','Redes',1], ['ladrillos','Ladrillos',1]]),
  ...series('trail', 'Geometría', [['triada','Tríada',1], ['aros','Aros',1], ['espiral','Espiral',1], ['panel','Panal',1], ['zigzag','Zigzag',1]]),
  ...series('trail', 'Tecnología', [['cursores','Cursores',1], ['nubeweb','La nube',1], ['cables','Cables',1], ['binario','Binario',1], ['correo','Cartas',1]]),
  ...series('graffiti', 'Pared', [['olas','Olas',2], ['sierra','Cumbres',2], ['brote','Brote',2], ['alas','Alas',2], ['chispa','Chispa',2]]),
  ...series('graffiti', 'Antojos', [['sandia','Sandía',2], ['taza','Café',2], ['helado','Helado',2], ['pizza','Pizza',1], ['dona','Dona',1]]),
  ...series('graffiti', 'Amigos', [['minino','Minino',2], ['pico','Pico de tucán',2], ['hongo','Honguito',2], ['rana','Ranita',1], ['oso','Osito',1]]),
  ...series('graffiti', 'De aquí', [['puravida','¡Pura vida!',2], ['tuanis','¡Tuanis!',2], ['balon','Balón',2], ['guitarra','Guitarra',2], ['corazon','Corazón',2]]),
  ...series('graffiti', 'Anime y tele', [['energia','Energía',1], ['casco','Casco alado',1], ['barril','Barril',1], ['ajolote','Ajolote',1], ['velero','Velero',1]]),
  ...series('graffiti', 'Juegos', [['bloque','Tierra',1], ['alada','Diadema',1], ['palmar','Palmera',1], ['cancha','Cancha',1], ['tubo','Tubería',1]]),
  ...series('graffiti', 'Geometría', [['piramide','Pirámide',1], ['mosaico','Mosaico',1], ['prisma','Prisma',1], ['diana','Diana',1], ['tesela','Teselas',1]]),
  ...series('graffiti', 'Tecnología', [['portatil','Portátil',1], ['wifi','Conexión',1], ['asistente','Ayudante',1], ['movil','Celular',1], ['codigo','Código',1]]),
  ...series('footprint', 'Calzado', [['botas','Botas',1], ['tacos','Tacos',1], ['tacones','Tacones',1], ['altas','Tenis altas',1], ['zuecos','Zuecos',1]]),
  ...series('footprint', 'Criaturas', [['patitas','Gatito',1], ['dino','Dinosaurio',1], ['robot','Robot',1], ['pato','Pato',1], ['fantasma','Fantasma',1]]),
  ...series('footprint', 'Playa', [['arena','Pies descalzos',2], ['sandalias','Chancletas',2], ['aletas','Aletas',1], ['concha','Concha',1], ['tortuga','Tortuga',1]]),
  ...series('footprint', 'Bosque', [['venado','Venado',1], ['conejo','Conejo',1], ['pajaro','Pájaro',1], ['serpiente','Serpiente',1], ['elefante','Elefante',1]]),
  ...series('footprint', 'Anime y tele', [['llama','Llamas',1], ['grebas','Grebas',1], ['parches','Parches',1], ['brotitos','Semillas',1], ['mapa','Mapa',1]]),
  ...series('footprint', 'Juegos', [['bloques','Peldaños',1], ['gelatina','Gelatina',1], ['llantas','Llantas',1], ['cesped','Césped',1], ['resorte','Resorte',1]]),
  ...series('footprint', 'Geometría', [['conos','Conos',1], ['ovalos','Óvalos',1], ['rombos','Rombos',1], ['trapecio','Trapecios',1], ['cruzados','Aspas',1]]),
  ...series('footprint', 'Tecnología', [['raton','Ratón',1], ['antenas','Antenas',1], ['circuito','Circuito',1], ['bateria','Batería',1], ['teclas','Teclas',1]]),
  ...series('coin', 'Costa Rica', [
    ['palmera', 'La Palmera', 1, 'Medio escudo de oro, desde 1825. Se retiró en 1831: llevaba una palmera sin permiso.'],
    ['arbolito', 'Arbolito', 1, 'Peseta de plata, hecha entre 1850 y 1875. El peso se usó hasta 1896.'],
    ['colonoro', 'Colón de oro', 1, 'Las primeras de colón, de 1897. El colón es la moneda del país desde 1896.'],
    ['cinco', 'El Cinco', 1, 'Hecha entre 1995 y 2016. Dejó de valer el 1 de julio de 2026.'],
    ['provincias', 'Siete provincias', 1, 'La nueva de 25: hecha en 2023, en circulación desde abril de 2025. Vigente.'],
  ]),
  ...series('trail', 'Costa Rica', [['mariposas','Mariposas',1], ['libelulas','Libélulas',1], ['notas','Notas',1], ['granos','Cafecitos',1], ['guarias','Guarias',1]]),
  ...series('graffiti', 'Costa Rica', [['perezoso','Perezoso',1], ['yiguirro','Yigüirro',1], ['chorreador','Chorreador',1], ['esfera','Esfera de piedra',1], ['playa','Playa',1]]),
  ...series('footprint', 'Aventura', [['astronauta','Astronauta',1], ['patines','Patines',1], ['raquetas','Raquetas de nieve',1], ['vaqueras','Vaqueras',1], ['payaso','Payaso',1]]),
];

export const saveOrder = [...classic.map(id => SHOP.find(i => i.id === id)), ...SHOP.filter(i => i.fresh)];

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
