import { beforeAll, expect, test } from 'vitest';
import { createTable, initPhysics } from './physics.js';
import { aimedVelocity, judge } from './shot.js';
import { RIVALS, planShot } from './rival.js';
import { catalogue } from './collection.js';

beforeAll(initPhysics);
function plan(rival, options) {
  let seed = 127;
  const gen = planShot(rival, options, () => (seed = seed * 48271 % 2147483647) / 2147483647);
  let step = gen.next();
  expect(step.done).toBe(false);
  while (!step.done) step = gen.next();
  return step.value;
}
test('each rival plays with the coin and footprints won by beating it', () => {
  for (const type of ['coin', 'footprint']) {
    const own = RIVALS.map(r => r[type]);
    expect(new Set(own).size).toBe(RIVALS.length);
    for (const r of RIVALS) {
      const item = catalogue(type).find(i => i.id === r[type]);
      expect(item?.need, r.id).toMatchObject({ type: 'award', id: r.id });
    }
  }
});
// The hand trembles after deciding, so an opening may leave the yard; it never throws short of the wall here.
test.each(RIVALS)('$name opens by reaching the wall', rival => {
  const { from, mark, power } = plan(rival, {});
  const table = createTable(null);
  table.throwCoin(aimedVelocity(mark, power, from), from);
  while (!table.shot.done) table.step();
  expect(['miss', 'left']).toContain(judge(table.shot));
  table.free();
});
test('respects the opening distance', () => {
  const target = { p: { x: 0.1, y: 0.001, z: 0.7 }, q: { x: 0, y: 0, z: 0, w: 1 } };
  const result = plan(RIVALS[2], { target, spot: { z: 3 }, yard: 'escuela' });
  expect(result.from.z).toBe(3);
});
