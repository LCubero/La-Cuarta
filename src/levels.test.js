import { expect, test } from 'vitest';
import { LEVELS, startLevel, reachable, playLevel, totalStars, isOpen } from './levels.js';

import { initPhysics, createTable, YARD } from './physics.js';
import { COIN, FROM, SIDE, MARK, aimedVelocity } from './shot.js';
import { YARDS } from './yards.js';
import { DAILIES } from './daily-levels.js';
import { dailyLevel } from './daily.js';

const hit = { wall: true, stopped: true, gap: 0.2 };
const level = { coins: [{}, {}], throws: 4, stars: [2, 3], need: 'cuarta' };

test('only the previous victory opens the next level', () => {
  expect(LEVELS).toHaveLength(72);
  expect(isOpen(0, {})).toBe(true);
  expect(isOpen(1, {})).toBe(false);
  const progress = { [LEVELS[0].id]: 2 };
  expect(isOpen(1, progress)).toBe(true);
  expect(totalStars(progress)).toBe(2);
});

test.each([{ wall: false }, { invalid: true }, { stopped: false }])('retries %o for free', flags => {
  const run = startLevel(level);
  expect(playLevel(run, { ...hit, ...flags })).toEqual(run);
});

test.each([0, 1, 2])('captures both in order after %i misses', misses => {
  let run = playLevel(startLevel(level), hit);
  expect(run).toMatchObject({ coin: 1, won: null, stars: 0 });
  for (let i = 0; i < misses; i++) run = playLevel(run, { ...hit, left: true });
  const end = playLevel(run, { ...hit, touch: true });
  expect(end).toMatchObject({ won: true, stars: 3 - misses });
  expect(playLevel(end, hit)).toEqual(end);
});

test('a cuarta is not enough when a touch is required', () => {
  const run = startLevel({ ...level, throws: 1, coins: [{}], need: 'touch' });
  expect(playLevel(run, hit).won).toBe(false);
  expect(playLevel(run, { ...hit, touch: true }).won).toBe(true);
});

test('old victories and their successors remain open', () => {
  const yards = ['barrio', 'escuela', 'pulperia', 'estacion', 'playa', 'iglesia'];
  expect(Object.keys(YARDS)).toEqual(yards);
  expect(LEVELS.map(l => l.id)).toEqual(yards.flatMap(y => Array.from({ length: 12 }, (_, i) => `${y}-${i + 1}`)));
  expect(totalStars(Object.fromEntries(LEVELS.map(l => [l.id, 3])))).toBe(216);
  LEVELS.forEach(({ id }, i) => {
    if (i) expect(isOpen(i, { [LEVELS[i - 1].id]: 1 }), id).toBe(true);
    expect(isOpen(i, { [id]: 1 }), id).toBe(true);
    if (i && id.endsWith('-1')) {
      for (const n of [5, 7, 9]) expect(isOpen(i, { [LEVELS[i - 1].yard + '-' + n]: 1 }), id).toBe(true);
      expect(isOpen(i, { [LEVELS[i - 9].id]: 1 })).toBe(false);
      const saved = Object.fromEntries(LEVELS.slice(i - 12, i - 3).map(l => [l.id, 3]));
      expect(isOpen(i - 3, saved)).toBe(true);
      expect(isOpen(i, saved)).toBe(true);
      expect(isOpen(i, {})).toBe(false);
    }
  });
});

const dailyCycle = Array.from({ length: 60 }, (_, i) => dailyLevel(new Date(i * 86400000).toISOString().slice(0, 10)));

test('daily layouts are exclusive and balanced across yards', () => {
  const layout = ({ yard, coins, place, obstacles, need }) => JSON.stringify([yard, coins, place, obstacles, need]);
  const seen = new Set(LEVELS.map(layout));
  for (const l of dailyCycle) {
    expect(seen.has(layout(l))).toBe(false);
    seen.add(layout(l));
  }
  expect(new Set(dailyCycle.map(l => l.hint)).size).toBe(60);
  for (const yard of Object.keys(YARDS)) expect(dailyCycle.filter(l => l.yard === yard)).toHaveLength(10);
});

test('the full sweep of what moves clears every target', () => {
  const moving = [...LEVELS, ...dailyCycle].filter(l => l.obstacles.some(o => o.move));
  expect(moving.length).toBeGreaterThanOrEqual(2);
  for (const l of moving) for (const o of l.obstacles.filter(o => o.move)) {
    for (const c of l.coins) {
      const dx = Math.max(0, Math.abs(c.x - o.x) - o.move.x);
      expect(Math.hypot(dx, c.z - o.z)).toBeGreaterThan(o.w / 2 + COIN.radius);
    }
  }
});

// Wall x, wall y and power, thrown from the place of each coin.
const seeds = [
  [[0, 0.18248407652717272, 0.23404836929591763]],
  [[0, 0.18852337616706422, 0.3699091336316937]],
  [[-0.47095143819737784, 0.07563387187925813, 0.39552456972446504]],
  [[-0.003544914284509093, 0.3448121803183165, 0.5672967878809649]],
  [[-0.38174358778341844, 0.4609168496825345, 0.1243758546860776], [0.3103663924366079, 0.659030193741913, 0.4987350965704467]],
  [[0, 0.8, 0.15]],
  [[0, 0.12, 0.15]],
  [[0, 0.16, 0.15]],
  [[-0.38, 0.16, 0.05], [0.35, 0.16, 0.05]],
  [[0, 0.16, 0.07692307692307693, 0.7]],
  [[0.317, 0.16, 0.23076923076923078], [-0.517, 0.16, 0.3076923076923077]],
  [[-0.577, 0.16, 0.6153846153846154, 4.6], [0.534, 0.16, 0.6153846153846154, 4.6], [0, 0.6, 0.3076923076923077, 2]],
  [[0, 0.16254996282167264, 0.46771280413387006]],
  [[0.75, 0.1468149323234404, 0.7012769586552293]],
  [[0, 0.9664079389937259, 0.8136312896542397]],
  [[-0.8, 0.12842830631343105, 0.5956450463578316], [0.85, 0.1406121815371384, 0.6952573578456684]],
  [[0, 0.16614598857525087, 0.17084542994426818]],
  [[-0.38, 0.12, 0.1], [0.38, 0.12, 0.15]],
  [[0, 0.12, 0.35, 0.7]],
  [[0, 0.16, 0.1, 0.7]],
  [[-0.39, 0.16, 0.6], [0.42, 0.16, 0.2], [0, 0.16, 0.3]],
  [[-0.42, 0.16, 0.23076923076923078, 3.4], [0.42, 0.16, 0.38461538461538464, 0.7]],
  [[-0.631, 0.16, 0.3076923076923077], [0.751, 0.6, 0.15384615384615385], [0.617, 0.16, 0.07692307692307693]],
  [[0, 0.16, 0.15384615384615385], [-0.68, 0.16, 0.38461538461538464], [0.68, 0.16, 0.3076923076923077]],
  [[0.6, 0.9365566928948075, 0.5334356043736616]],
  [[-0.1258993934774303, 0.1343560607425664, 0.7445067536851888]],
  [[-0.45, 0.4988043658653294, 0.36128723776493554], [-0.45, 0.33855276546373625, 0.4504256214389697]],
  [[0.5, 0.12867999251404777, 0.21993220466651592]],
  [[-0.65, 0.19166940820015474, 0.0216693580577473], [0.55, 0.4435610058454615, 0.7210943052270888], [0, 0.4290084355850743, 0.16182843926913498]],
  [[0, 0.12, 0.25]],
  [[0, 0.6, 0.2, 0.7]],
  [[-0.3, 0.16, 0.25]],
  [[0.21, 0.16, 0.1, 3], [-0.59, 0.16, 0.35, 0.7]],
  [[0.15, 0.16, 0.6923076923076923, 0.7]],
  [[-0.288, 0.16, 0.15384615384615385], [0.542, 0.16, 0.07692307692307693], [0.153, 0.34, 0.6153846153846154]],
  [[-0.48, 0.16, 0.23076923076923078, 3.4], [0.48, 0.34, 0.07692307692307693, 2]],
  [[-0.6, 0.10275460617745044, 0.49569609378264107]],
  [[0.13791607481796112, 0.8892455021465409, 0.40136176306352106]],
  [[-0.78, 0.6600673150085226, 0.8270220822966761], [0.78, 1.0153602674581856, 0.1443859509305963]],
  [[0, 0.3793714381825977, 0.43224376014538285]],
  [[-0.6038849399037123, 0.7402373461798939, 0.12411454138071952], [0, 1.2986097649757797, 0.5379726146012417], [0.5193845812945554, 0.3587116460496148, 0.33488871746458515]],
  [[0, 0.8, 0.7]],
  [[-0.3, 0.6, 0.6, 0.7], [0.3, 0.6, 0.3, 3]],
  [[0, 0.85, 0.3]],
  [[-0.35, 0.16, 0.25], [0.35, 0.16, 0.35]],
  [[-0.501, 0.16, 0.15384615384615385], [0.48, 0.16, 0.5384615384615384]],
  [[0.396, 0.34, 0.46153846153846156, 3.4], [-0.537, 0.16, 0.3076923076923077, 4.6], [0.137, 0.16, 0.07692307692307693, 0.7]],
  [[0, 0.16, 0.23076923076923078], [0.78, 0.16, 0.23076923076923078], [-0.78, 0.16, 0.38461538461538464]],
  [[0.03, 0.52, 0.26]],
  [[0.02, 0.48, 0.44]],
  [[-0.02, 1.04, 0.58]],
  [[-0.59, 0.77, 0.41], [0.62, 0.46, 0.56]],
  [[0.3, 0.16, 0.5]],
  [[-0.33, 0.34, 0.4, 2.19], [0.33, 0.26, 0.31, 0.8]],
  [[-0.57, 0.42, 0.35, 1.99], [0.01, 0.68, 0.53, 0.91], [0.59, 0.51, 0.52, 4.49]],
  [[0, 0.6, 0.3]],
  [[0, 0.16, 0.05, 0.7], [0, 0.16, 0.5, 0.7]],
  [[0, 0.16, 0.23076923076923078, 3.4]],
  [[0.327, 0.16, 0.3076923076923077], [-0.567, 0.16, 0.3076923076923077], [-0.147, 0.16, 0.6923076923076923]],
  [[-0.4, 0.16, 0.23076923076923078, 3.4], [0.4, 0.16, 0.3076923076923077, 4.6]],
  [[0, 0.16, 0.05]],
  [[-0.1, 0.16, 0.2]],
  [[0, 0.6, 0.5]],
  [[0.6, 0.16, 0.1]],
  [[-0.31, 0.16, 0.05], [0.28, 0.16, 0.4]],
  [[-0.78, 0.16, 0.05], [0, 0.85, 0.55]],
  [[0, 0.16, 0.15], [0, 0.16, 0.1]],
  [[0.58, 0.16, 0.1], [-0.67, 0.16, 0.1], [-0.08, 0.16, 0.1]],
  [[-0.68, 0.16, 0.2], [0.68, 0.16, 0.1], [0, 0.16, 0.25]],
  [[-0.512, 0.16, 0.3076923076923077], [0, 0.16, 0.23076923076923078], [0.492, 0.16, 0.46153846153846156]],
  [[0.48, 0.16, 0.46153846153846156, 2], [-0.48, 0.16, 0.3076923076923077, 4.6], [0, 0.16, 0.23076923076923078, 3.4]],
  [[0.85, 0.16, 0.3076923076923077, 4.6], [-0.85, 0.16, 0.23076923076923078, 3.4], [0, 0.16, 0.23076923076923078, 3.4]],
];

test('church tiles keep fast and slow throws above ground and let them settle flat', async () => {
  await initPhysics();
  for (const x of [-0.6, 0, 0.6]) for (const y of [0.1, 0.6, 1.2]) for (const power of [0.1, 0.5, 1]) {
    const table = createTable(null, { yard: 'iglesia' });
    table.throwCoin(aimedVelocity({ x, y }, power));
    let minimum = Infinity;
    while (!table.shot.done) {
      table.step();
      const p = table.coin.now.p;
      minimum = Math.min(minimum, p.y, p.z);
    }
    const { q } = table.coin.now;
    expect(minimum).toBeGreaterThan(-COIN.half);
    expect(table.shot.wall).toBe(true);
    if (!table.shot.left) {
      expect(table.shot.stopped).toBe(true);
      expect(Math.abs(1 - 2 * (q.x ** 2 + q.z ** 2))).toBeGreaterThan(0.99);
    }
    table.free();
  }
});

test('twelve playable levels per yard, with a winning line for every coin', async () => {
  await initPhysics();
  expect(new Set(LEVELS.map(l => l.id)).size).toBe(72);
  for (const yard of Object.keys(YARDS)) {
    expect(LEVELS.filter(l => l.yard === yard)).toHaveLength(12);
  }
  for (const [index, l] of LEVELS.entries()) checkLine(l, seeds[index]);
});

// In authored order, independent of the shuffle.
const dailySeeds = [
  [[-0.052, 0.16, 0.38461538461538464, 0.7]],
  [[-0.445, 0.16, 0.3076923076923077]],
  [[-0.576, 0.16, 0.15384615384615385], [-0.473, 0.16, 0.07692307692307693]],
  [[0.608, 0.16, 0.3076923076923077], [-0.923, 0.16, 0.15384615384615385]],
  [[0.802, 0.16, 0.15384615384615385, 2], [0.827, 0.16, 0.07692307692307693, 0.7]],
  [[-0.265, 0.16, 0.38461538461538464], [0, 0.16, 0.6153846153846154], [0.261, 0.16, 0.23076923076923078]],
  [[-0.51, 0.16, 0.23076923076923078, 3.4]],
  [[-1.08, 0.16, 0.15384615384615385, 2], [1.08, 0.16, 0.23076923076923078, 3.4], [-0.85, 0.16, 0.23076923076923078, 3.4]],
  [[0.06, 0.16, 0.38461538461538464]],
  [[0.64, 0.16, 0.3076923076923077, 4.6], [-0.64, 0.16, 0.23076923076923078, 3.4]],
  [[0.112, 0.16, 0.3076923076923077, 4.6]],
  [[-0.9, 0.16, 0.15384615384615385], [-0.885, 0.16, 0.07692307692307693]],
  [[-0.431, 0.16, 0.07692307692307693], [0.434, 0.16, 0.38461538461538464], [0.432, 0.16, 0.07692307692307693]],
  [[0.035, 0.34, 0.07692307692307693]],
  [[0, 0.16, 0.3076923076923077, 4.6]],
  [[0.966, 0.16, 0.07692307692307693], [0.835, 0.16, 0.07692307692307693]],
  [[-0.71, 0.16, 0.07692307692307693, 0.7], [0.71, 0.16, 0.15384615384615385, 2], [0, 0.16, 0.15384615384615385, 2]],
  [[0.303, 0.16, 0.07692307692307693], [0.336, 0.16, 0.07692307692307693]],
  [[0.534, 0.16, 0.23076923076923078, 3.4], [-0.173, 0.16, 0.15384615384615385, 2]],
  [[-0.383, 0.16, 0.15384615384615385]],
  [[-0.15, 0.16, 0.5384615384615384, 3.4], [0.582, 0.16, 0.15384615384615385, 2]],
  [[0.73, 0.16, 0.23076923076923078]],
  [[-0.451, 0.16, 0.3076923076923077, 4.6], [0, 0.16, 0.07692307692307693, 0.7], [0.427, 0.16, 0.07692307692307693, 0.7]],
  [[-0.513, 0.16, 0.6923076923076923]],
  [[0.12, 0.16, 0.7692307692307693, 2]],
  [[-0.48, 0.16, 0.23076923076923078, 3.4], [0.48, 0.16, 0.38461538461538464, 0.7]],
  [[0.577, 0.16, 0.46153846153846156], [-0.121, 0.16, 0.6153846153846154], [-0.255, 0.16, 0.38461538461538464]],
  [[-1.05, 0.16, 0.7692307692307693, 2]],
  [[-0.954, 0.16, 0.3076923076923077, 4.6], [-0.746, 0.16, 0.46153846153846156, 2]],
  [[0.342, 0.16, 0.46153846153846156, 2]],
  [[-0.22, 0.16, 0.38461538461538464, 0.7]],
  [[0.5, 0.16, 0.23076923076923078]],
  [[-0.682, 0.16, 0.6153846153846154], [0.769, 0.16, 0.6153846153846154]],
  [[0.75, 0.16, 0.38461538461538464], [0.85, 0.16, 0.5384615384615384]],
  [[-0.68, 0.16, 0.38461538461538464, 0.7], [0, 0.16, 0.23076923076923078, 3.4], [0.68, 0.16, 0.5384615384615384, 3.4]],
  [[0.339, 0.16, 0.7692307692307693]],
  [[-0.311, 0.16, 0.07692307692307693], [-0.26, 0.16, 0.15384615384615385]],
  [[0, 0.16, 0.3076923076923077, 4.6]],
  [[-0.865, 0.16, 0.07692307692307693], [0.597, 0.16, 0.15384615384615385], [-0.682, 0.34, 0.6153846153846154]],
  [[0.44, 0.16, 0.6923076923076923, 0.7], [-0.284, 0.16, 0.3076923076923077, 4.6]],
  [[0, 0.16, 0.3076923076923077, 4.6]],
  [[-0.44, 0.16, 0.07692307692307693], [0.194, 0.16, 0.38461538461538464]],
  [[-0.54, 0.16, 0.15384615384615385, 2]],
  [[-0.369, 0.16, 0.5384615384615384]],
  [[0.596, 0.16, 0.15384615384615385, 2], [-0.463, 0.16, 0.07692307692307693, 0.7], [0.424, 0.16, 0.15384615384615385, 2]],
  [[0.723, 0.16, 0.07692307692307693], [0.748, 0.16, 0.07692307692307693]],
  [[-0.85, 0.16, 0.15384615384615385, 2], [0.85, 0.16, 0.15384615384615385, 2], [0, 0.16, 0.23076923076923078, 3.4]],
  [[0.297, 0.16, 0.07692307692307693]],
  [[-0.8, 0.16, 0.3076923076923077, 4.6]],
  [[0.393, 0.16, 0.15384615384615385, 2], [-0.542, 0.16, 0.23076923076923078, 3.4]],
  [[0, 0.34, 0.07692307692307693]],
  [[-0.53, 0.16, 0.15384615384615385], [0.53, 0.16, 0.3076923076923077]],
  [[-0.544, 0.16, 0.15384615384615385, 2], [-0.016, 0.16, 0.15384615384615385, 2], [0.449, 0.16, 0.38461538461538464, 0.7]],
  [[0.126, 0.6, 0.15384615384615385, 4.6]],
  [[0.65, 0.16, 0.23076923076923078]],
  [[-0.473, 0.16, 0.15384615384615385, 2], [0.414, 0.16, 0.15384615384615385, 2]],
  [[-0.94, 0.16, 0.07692307692307693], [-0.862, 0.16, 0.3076923076923077]],
  [[0, 0.16, 0.23076923076923078, 3.4], [0.62, 0.16, 0.38461538461538464, 0.7], [-0.62, 0.16, 0.23076923076923078, 3.4]],
  [[-0.034, 0.16, 0.46153846153846156]],
  [[-0.38, 0.16, 0.3076923076923077, 4.6], [0.35, 0.16, 0.38461538461538464, 0.7]],
];

test.each(Object.keys(YARDS))('three stars on every daily in %s', async yard => {
  await initPhysics();
  for (const l of dailyCycle.filter(l => l.yard === yard)) checkLine(l, dailySeeds[DAILIES.findIndex(d => d.name === l.name)]);
});

function checkLine(l, line) {
  expect(l.stars[0]).toBe(l.coins.length + (l.coins.length > 2 ? 1 : 0)); // one spare throw with three coins
  expect(l.stars[1]).toBeGreaterThan(l.stars[0]);
  expect(l.throws).toBeGreaterThan(l.stars[1]);
  let run = startLevel(l);
  for (const [i, coin] of l.coins.entries()) {
    expect(Math.abs(coin.x) + COIN.radius).toBeLessThan(YARD.x);
    expect(coin.z).toBeGreaterThan(COIN.radius);
    expect(coin.z + COIN.radius).toBeLessThan(YARD.z);
    for (const box of l.obstacles) {
      const dx = Math.abs(coin.x - box.x) - box.w / 2;
      const dz = Math.abs(coin.z - box.z) - box.d / 2;
      expect(Math.max(dx, dz)).toBeGreaterThan(COIN.radius);
    }
    const [x, y, power, clock] = line[i];
    const from = { ...FROM, ...(coin.from ?? l.place) };
    expect(Math.abs(from.x) <= SIDE && from.z >= 1.5 && from.z <= 3.9).toBe(true);
    expect(Math.abs(x) <= MARK.x && y >= MARK.minY && y <= MARK.maxY).toBe(true);
    expect(power > 0 && power <= 1).toBe(true);
    const table = createTable({ p: { ...coin, y: COIN.half }, q: { x: 0, y: 0, z: 0, w: 1 } }, l);
    if (l.obstacles.some(o => o.move)) expect(clock).toBeTypeOf('number');
    table.throwCoin(aimedVelocity({ x, y }, power, from), from, undefined, undefined, clock);
    while (!table.shot.done) table.step();
    run = playLevel(run, table.shot);
    table.free();
    expect(run.coin, l.id).toBe(i + 1);
  }
  expect(run.stars).toBe(3);
}

test('the cart closes the way for a while and leaves it open for longer', () => {
  const l = LEVELS.find(({ id }) => id === 'pulperia-7');
  const [coin] = l.coins;
  const { period } = l.obstacles[0].move;
  const won = Array.from({ length: 20 }, (_, i) => {
    const table = createTable({ p: { ...coin, y: COIN.half }, q: { x: 0, y: 0, z: 0, w: 1 } }, l);
    const from = { ...FROM, ...coin.from };
    table.throwCoin(aimedVelocity({ x: 0, y: 0.6 }, 0.2, from), from, undefined, undefined, (period * i) / 20);
    while (!table.shot.done) table.step();
    const { coin: ahead } = playLevel(startLevel(l), table.shot);
    table.free();
    return ahead === 1;
  }).filter(Boolean).length;
  expect(won).toBeGreaterThanOrEqual(12);
  expect(won).toBeLessThanOrEqual(18);
});

test('every challenge says where to throw from', () => {
  for (const l of [...LEVELS, ...['2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25'].map(dailyLevel)]) {
    for (const coin of l.coins) {
      const { x, z } = coin.from ?? l.place;
      expect(Math.abs(x) <= SIDE && z >= 1.5 && z <= 3.9, l.id).toBe(true);
    }
  }
});

test('the stars still within reach go down with every spare throw', () => {
  for (const level of LEVELS) {
    let run = startLevel(level);
    expect(reachable(run)).toBe(3);
    for (let used = 0; used < level.throws; used++) {
      // Winning every coin left from here gives exactly what was promised.
      let end = { ...run, used };
      const promised = reachable(end);
      if (used + level.coins.length > level.throws) break;
      while (end.won === null) end = playLevel(end, { wall: true, touch: true });
      expect(end.stars, level.id).toBe(promised);
    }
  }
});
