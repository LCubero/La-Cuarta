import { expect, test } from 'vitest';
import { SHOP, buy, balance } from './shop.js';
import { AWARDS, earned, stacked } from './awards.js';
import { ALL_COINS, wardrobe } from './collection.js';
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
  for (const i of SHOP) expect(buy(prefs, i.id)).toBe(true);
  expect(balance(prefs) / budget).toBeCloseTo(.1, 2);
});

test('0.8.0 wardrobe, records and money survive a round trip', () => {
  const owned = 'luna pez rayo gato estrella ancla violeta rosa arena sandalias hielo brasa menta apodo olas sierra brote alas sandia corazon chispa balon minino guitarra taza pico helado hongo puravida tuanis'.split(' ');
  const old = { owned, coin: 'gato', trail: 'menta', footprint: 'arena', streak: 25, awards: ['first','yard'], counts: { throws: 300, wins: 250, touches: 100, duels: 20 }, progress: { 'estacion-4': 3 } };
  let data = JSON.stringify(old);
  const storage = { getItem: () => data, setItem: (_, s) => { data = s; } };
  const prefs = load(storage);
  save(prefs, storage);
  expect(load(storage)).toMatchObject(old);
  expect(SHOP.filter(i => owned.includes(i.id)).reduce((s,i) => s+i.price,0)).toBe(137);
  expect(earned(old.awards, { ...prefs, ...wardrobe(prefs), type: 'records' })).toEqual(expect.arrayContaining(['inferno','legend','collector','outfit','vault','resonance']));
});

for (const [id, key, n] of [['inferno','streak',20],['legend','streak',25],['vault','wins',250],['resonance','touches',100],['collector','purchases',10],['outfit','worn',3],['bells','church',1],['choir','church',9],['universe','stars',162]]) {
  test(id + ' threshold', () => {
    for (const value of [n-1,n]) {
      const levels = key === 'stars' ? {...progress, 'iglesia-9': value-159} : Object.fromEntries(Array.from({length:value}, (_,i)=>['iglesia-'+(i+1),1]));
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
