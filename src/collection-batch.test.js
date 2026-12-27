import { expect, test } from 'vitest';
import { SHOP, buy, balance } from './shop.js';
import { AWARDS, earned, stacked } from './awards.js';
import { ALL_COINS, wardrobe, catalogue, available } from './collection.js';
import { load, save } from './store.js';
import { LEVELS } from './levels.js';
import { COIN, aimedVelocity } from './shot.js';
import { createTable, finish, initPhysics } from './physics.js';

const progress = Object.fromEntries(LEVELS.map(l => [l.id, 3]));
test('grouped catalogue fits the complete star budget', () => {
  const items = [...ALL_COINS, ...SHOP.filter(i => i.type !== 'coin')];
  expect(items.every(i => i.group)).toBe(true);
  expect(new Set(items.map(i => i.id)).size).toBe(items.length);
  expect(new Set(AWARDS.map(i => i.id)).size).toBe(42);
  const prefs = { progress, awards: AWARDS.map(i => i.id) };
  const budget = balance(prefs);
  for (const i of SHOP) expect(buy(prefs, i.id)).toBe(i.price > 0);
  expect(balance(prefs) / budget).toBeGreaterThanOrEqual(.1);
});

test('0.8.0 wardrobe, records and money survive a round trip', () => {
  const owned = 'luna pez rayo gato estrella ancla violeta rosa arena sandalias hielo brasa menta apodo olas sierra brote alas sandia corazon chispa balon minino guitarra taza pico helado hongo puravida tuanis'.split(' ');
  const old = { owned, coin: 'gato', trail: 'menta', footprint: 'arena', streak: 25, awards: ['first','yard'], counts: { throws: 300, wins: 250, touches: 100, duels: 20 }, progress: { 'estacion-4': 3 } };
  let data = JSON.stringify(old);
  const storage = { getItem: () => data, setItem: (_, s) => { data = s; } };
  const prefs = load(storage);
  save(prefs, storage);
  expect(load(storage)).toMatchObject(old);
  expect(SHOP.filter(i => owned.includes(i.id)).reduce((s,i) => s+i.price,0)).toBeLessThanOrEqual(137);
  expect(earned(old.awards, { ...prefs, ...wardrobe(prefs), type: 'records' })).toEqual(expect.arrayContaining(['inferno','legend','collector','outfit','vault','resonance']));
});

for (const [id, key, n] of [['inferno','streak',20],['legend','streak',25],['vault','wins',250],['resonance','touches',100],['collector','purchases',10],['outfit','worn',3],['bells','church',1],['choir','church',9],['universe','stars',162]]) {
  test(id + ' threshold', () => {
    for (const value of [n-1,n]) {
      const levels = key === 'stars' ? Object.fromEntries(LEVELS.slice(0, Math.ceil(value / 3)).map((l, i) => [l.id, Math.min(3, value - 3 * i)])) : Object.fromEntries(Array.from({length:value}, (_,i)=>['iglesia-'+(i+1),1]));
      const ids = earned([], {type:'records', counts:{[key]:value}, [key]:value, progress:levels});
      expect(ids.includes(id)).toBe(value === n);
    }
  });
}
for (const [id,key,n] of [['distance','z',3.8],['tower','peak',2],['power','speed',8],['corner','x',1.5]]) {
  test(id + ' winning throw threshold', () => {
    for (const value of [n-.001,n]) for (const kind of ['miss','cuarta']) {
      const ids = earned([], {type:'throw',kind,from:{[key]:value},shot:{[key]:value}});
      expect(ids.includes(id)).toBe(kind === 'cuarta' && value === n);
    }
  });
}
const flat = (x,y,z=0) => ({p:{x,y,z}, q:{x:0,y:0,z:0,w:1}});
test('only a stable overlapping stack counts, either way up', () => {
  const a = flat(0,.001), b = flat(0,.003);
  expect(stacked(b,a)).toBe(true);
  for (const c of [flat(COIN.radius*2,.003),flat(0,.001),flat(0,.006),{...b,q:{x:Math.SQRT1_2,y:0,z:0,w:Math.SQRT1_2}}]) expect(stacked(a,c)).toBe(false);
  for (const stopped of [false,true]) expect(earned([], {type:'throw',kind:'touch',shot:{stopped},coin:a,other:b}).includes('stack')).toBe(stopped);
});

test('Rapier can leave the thrown coin on the target after hitting the wall', async () => {
  await initPhysics();
  // One of five stacks in a 180-shot sweep near the solo stopping point.
  const t = createTable(flat(0, COIN.half, 0.32544697403907774));
  try {
    t.throwCoin(aimedVelocity({ x: 0, y: .15 }, .2));
    finish(t);
    expect(t.shot).toMatchObject({ wall: true, invalid: false, touch: true, stopped: true });
    expect(t.coin.now.p.y).toBeGreaterThan(t.rival.now.p.y);
    expect(stacked(t.coin.now, t.rival.now)).toBe(true);
  } finally {
    t.free();
  }
});

const before = {
  luna: 4, pez: 7, rayo: 9, gato: 15, estrella: 6, ancla: 7,
  violeta: 4, rosa: 5, arena: 3, sandalias: 3, hielo: 5, brasa: 7,
  menta: 9, apodo: 0, olas: 4, sierra: 6, brote: 7, alas: 10,
  sandia: 2, corazon: 2, chispa: 2, balon: 2, minino: 2, guitarra: 2,
  taza: 2, pico: 2, helado: 2, hongo: 2, puravida: 3, tuanis: 3,
  abeto: 1, regalo: 2, cascabel: 2, baston: 1, mando: 2, espada: 2,
  gema: 1, invasor: 3, ninja: 2, mecha: 3, varita: 2, shuriken: 1,
  bigote: 1, lengua: 2, ovni: 2, torre: 2, pluma: 2, brujula: 2,
  orbita: 1, gota: 1, cubo: 1, audifonos: 2, senal: 2, camara: 2,
  centellas: 2, burbujas: 2, astros: 3, pixeles: 2, nieve: 3, latidos: 3,
  duo: 2, arcoiris: 4, cometa: 3, botas: 1, tacos: 2, tacones: 2,
  altas: 2, zuecos: 1, patitas: 2, dino: 2, robot: 2, pato: 2,
  fantasma: 2,
};

test('0.9.0 keeps every purchase and equipped design without price increases', () => {
  const owned = Object.keys(before);
  const old = { owned, coin: 'cubo', trail: 'duo', footprint: 'robot' };
  const restored = load({ getItem: () => JSON.stringify(old) });
  expect(restored).toMatchObject({ ...old, owned: expect.arrayContaining(owned) });
  expect(restored.owned).toHaveLength(owned.length);
  expect(balance(restored)).toBe(0);
  for (const id of owned) expect(SHOP.find(i => i.id === id).price).toBeLessThanOrEqual(before[id]);
});

test('legacy chess ids stay equipped after the relief changes', () => {
  const pieces = catalogue('coin').filter(item => item.group === 'Ajedrez');
  expect(pieces.map(i => i.name)).toEqual(['Torre', 'Alfil', 'Dama', 'Caballo', 'Rey']);
  expect(catalogue('coin').filter(i => i.group === 'Geometría').map(i => i.name))
    .toEqual(['Círculos','Rombo','Cubo','Triángulo','Hexágono']);
  for (const coin of ['torre','pluma','brujula','orbita','gota','cubo']) {
    const old = { coin, owned: [coin] };
    expect(load({ getItem: () => JSON.stringify(old) })).toMatchObject(old);
  }
});

test('the first two stars each win a different design, then records travel across tabs', () => {
  let data;
  const storage = { getItem: () => data, setItem: (_, s) => { data = s; } };
  const a = load(storage), b = load(storage);
  const spot = { x: 0, y: 1, size: 1 };
  a.progress['barrio-1'] = 1;
  a.trail = 'abejitas';
  a.footprint = 'herradura';
  save(a, storage);
  expect(load(storage)).toMatchObject({ trail: 'abejitas', footprint: null });
  b.progress['barrio-1'] = 2;
  b.footprint = 'herradura';
  b.murals = { solcito: spot };
  save(b, storage);
  expect(load(storage)).toMatchObject({ footprint: 'herradura', murals: {} });
  a.progress['barrio-1'] = 3;
  save(a, storage);
  save(b, storage);
  expect(load(storage)).toMatchObject({ footprint: 'herradura', murals: { solcito: spot } });
  expect(wardrobe(load(storage)).purchases).toBe(0);
});

const categories = ['coin','trail','graffiti','footprint'];
test('all designs have unique names and ids', () => {
  const items = categories.flatMap(catalogue);
  for (const key of ['id','name']) expect(new Set(items.map(i => i[key])).size).toBe(220);
});

test.each(categories)('%s has eleven equal groups, two earned and nine paid', type => {
  const items = catalogue(type);
  expect(items).toHaveLength(55);
  // The owner did not want Costa Rican food as footprints.
  expect(items.filter(i => i.group === (type === 'footprint' ? 'Aventura' : 'Costa Rica'))).toHaveLength(5);
  if (type !== 'coin') {
    for (const group of ['Anime y tele', 'Juegos', 'Geometría', 'Tecnología']) {
      expect(items.slice(10).filter(i => i.group === group)).toHaveLength(5);
    }
  }
  expect(new Set(items.map(i => i.group)).size).toBe(11);
  for (let i = 0; i < 55; i += 5) {
    expect(new Set(items.slice(i,i+5).map(item => item.group)).size).toBe(1);
  }
  expect(new Set(items.slice(0,10).map(i => i.need.type))).toEqual(
    new Set(['stars','streak','days','award', ...(type === 'graffiti' ? ['nickname'] : [])]));
  expect(items.slice(10).every(i => Number.isInteger(i.price) && i.price >= 1 && !i.need)).toBe(true);
  const full = { progress, awards: AWARDS.map(a => a.id), streak: 10, daily: { best: 3 } };
  for (const item of items.slice(0,10)) {
    expect(item.price).toBe(0);
    expect(item.need).toBeTruthy();
    expect(available(item, full, 'Sol')).toBe(true);
    const key = type === 'graffiti' ? 'murals' : type;
    const selected = key === 'murals' ? { [item.id]: { x: 0, y: 1, size: 1 } } : item.id;
    const read = records => load({ getItem: () => JSON.stringify({ ...records, [key]: selected, owned: [item.id] }) })[key];
    if (item.id !== 'apodo') {
      expect(read(full)).toEqual(selected);
      if (item.need.goal) expect(read({})).not.toEqual(selected);
    }
  }
});

test('the signature stays listed but requires a nickname', () => {
  const item = catalogue('graffiti').find(i => i.id === 'apodo');
  expect(buy({}, item.id)).toBe(false);
  expect(available(item, {}, '')).toBe(false);
  expect(available(item, {}, 'Sol')).toBe(true);
});
