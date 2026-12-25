import { AWARDS } from './awards.js';
import { totalStars } from './levels.js';

function series(type, group, items) {
  return items.map(([id, name, price]) => ({ id, name, price, type, group, fresh: true }));
}

const classic = [
  { id: 'luna', type: 'coin', name: 'Media luna', price: 4 },
  { id: 'pez', type: 'coin', name: 'Pez', price: 7 },
  { id: 'rayo', type: 'coin', name: 'Relámpago', price: 9 },
  { id: 'gato', type: 'coin', name: 'Gato lunar', price: 15 },
  { id: 'estrella', type: 'coin', name: 'Lucero', price: 6 },
  { id: 'ancla', type: 'coin', name: 'Ancla', price: 7 },
  { id: 'violeta', type: 'trail', name: 'Violeta', price: 4 },
  { id: 'rosa', type: 'trail', name: 'Pitahaya', price: 5 },
  { id: 'arena', type: 'footprint', name: 'Pies descalzos', price: 3 },
  { id: 'sandalias', type: 'footprint', name: 'Chancletas', price: 3 },
  { id: 'hielo', type: 'trail', name: 'Hielo', price: 5 },
  { id: 'brasa', type: 'trail', name: 'Brasa', price: 7 },
  { id: 'menta', type: 'trail', name: 'Menta', price: 9 },
  { id: 'apodo', type: 'graffiti', name: 'Tu apodo', text: 'Gratis: es tu firma.', price: 0 },
  { id: 'olas', type: 'graffiti', name: 'Olas', price: 4 },
  { id: 'sierra', type: 'graffiti', name: 'Cumbres', price: 6 },
  { id: 'brote', type: 'graffiti', name: 'Brote', price: 7 },
  { id: 'alas', type: 'graffiti', name: 'Alas', price: 10 },
  { id: 'sandia', type: 'graffiti', name: 'Sandía', price: 2 },
  { id: 'corazon', type: 'graffiti', name: 'Corazón', price: 2 },
  { id: 'chispa', type: 'graffiti', name: 'Chispa', price: 2 },
  { id: 'balon', type: 'graffiti', name: 'Balón', price: 2 },
  { id: 'minino', type: 'graffiti', name: 'Minino', price: 2 },
  { id: 'guitarra', type: 'graffiti', name: 'Guitarra', price: 2 },
  { id: 'taza', type: 'graffiti', name: 'Café', price: 2 },
  { id: 'pico', type: 'graffiti', name: 'Tucán', price: 2 },
  { id: 'helado', type: 'graffiti', name: 'Helado', price: 2 },
  { id: 'hongo', type: 'graffiti', name: 'Honguito', price: 2 },
  { id: 'puravida', type: 'graffiti', name: '¡Pura vida!', price: 3 },
  { id: 'tuanis', type: 'graffiti', name: '¡Tuanis!', price: 3 },
];

export const SHOP = [
  ...classic.map(item => ({ ...item, group: { coin: 'Clásicas', trail: 'Colores', footprint: 'Playa', graffiti: 'Pared' }[item.type] })),
  ...series('coin', 'Navidad', [['abeto','Pino',1], ['regalo','Regalo',2], ['cascabel','Cascabel',2], ['baston','Bastón',1]]),
  ...series('coin', 'Juegos', [['mando','Control',2], ['espada','Espada',2], ['gema','Gema',1], ['invasor','Invasor',3]]),
  ...series('coin', 'Anime', [['ninja','Ninja',2], ['mecha','Mecha solar',3], ['varita','Varita',2], ['shuriken','Estrella ninja',1]]),
  ...series('coin', 'Chistosas', [['bigote','Bigotón',1], ['lengua','¡Bua!',2], ['ovni','Platillo',2]]),
  ...series('coin', 'Serias', [['torre','Fortaleza',2], ['pluma','Plumilla',2], ['brujula','Brújula',2]]),
  ...series('coin', 'Limpias', [['orbita','Órbita',1], ['gota','Gota',1], ['cubo','Cubo',1]]),
  ...series('coin', 'De hoy', [['audifonos','Audífonos',2], ['senal','En línea',2], ['camara','Cámara',2]]),
  ...series('trail', 'Destellos', [['centellas','Centellas',2], ['burbujas','Burbujas',2], ['astros','Estrellitas',3], ['pixeles','Píxeles',2], ['nieve','Nevada',3], ['latidos','Latidos',3]]),
  ...series('trail', 'Cintas', [['duo','Amanecer',2], ['arcoiris','Arcoíris',4], ['cometa','Cometa',3]]),
  ...series('footprint', 'Calzado', [['botas','Botas',1], ['tacos','Tacos',2], ['tacones','Tacones',2], ['altas','Tenis altas',2], ['zuecos','Zuecos',1]]),
  ...series('footprint', 'Criaturas', [['patitas','Gatito',2], ['dino','Dinosaurio',2], ['robot','Robot',2], ['pato','Pato',2], ['fantasma','Fantasma',2]]),
];

export function balance(prefs) {
  const spent = SHOP.reduce((sum, item) => sum + (prefs.owned?.includes(item.id) ? item.price : 0), 0);
  const rewards = AWARDS.filter(a => prefs.awards?.includes(a.id)).length * 2;
  return Math.max(0, totalStars(prefs.progress ?? {}) + rewards - spent);
}

export function buy(prefs, id) {
  const item = SHOP.find(i => i.id === id);
  if (!item || prefs.owned?.includes(id) || balance(prefs) < item.price) return false;
  prefs.owned = [...(prefs.owned ?? []), id];
  if (item.type !== 'graffiti') prefs[item.type] = id;
  return true;
}
