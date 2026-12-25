import { beforeAll, describe, expect, it } from 'vitest';
import { COIN, FROM, MARK, arcPoint, aimedVelocity, autoMark, bonuses, focusOpen, judge, launch, panBy, points, pullPower, settle, sideAt, swipePower, swipeThrow, zoomAt } from './shot.js';
import { createTable, finish, initPhysics, rivalShot } from './physics.js';

const hit = { wall: true, invalid: false, touch: false, left: false, stopped: true, gap: 1 };

describe('judge', () => {
  it.each([
    [0.199, 'cuarta'],
    [0.2, 'cuarta'],
    [0.201, 'miss'],
  ])('measures a gap of %s m as %s', (gap, kind) => {
    expect(judge({ ...hit, gap })).toBe(kind);
  });

  it('puts a touch before the measurement', () => {
    expect(judge({ ...hit, touch: true, gap: 0.5 })).toBe('touch');
  });

  it('repeats a shot that missed the wall or landed first', () => {
    expect(judge({ ...hit, wall: false, gap: 0 })).toBe('repeat');
    expect(judge({ ...hit, invalid: true, touch: true, gap: 0 })).toBe('repeat');
  });

  it('loses a coin that leaves the yard and repeats one that never stops', () => {
    expect(judge({ ...hit, left: true })).toBe('left');
    expect(judge({ ...hit, stopped: false, gap: 0.1 })).toBe('timeout');
  });
});

describe('points', () => {
  const easy = { x: 0, z: 2.5 };

  it('gives 1 for a cuarta, 2 for a touch and nothing for a shot that did not win', () => {
    expect(points('cuarta', [])).toBe(1);
    expect(points('touch', [])).toBe(2);
    for (const kind of ['miss', 'left', 'repeat', 'timeout']) expect(points(kind, ['costado', 'distancia'])).toBe(0);
  });

  it('adds 1 for each difficulty', () => {
    expect(points('touch', bonuses({ x: -0.5, z: 3 }, { z: 0.8 }))).toBe(5);
  });

  it.each([
    [{ x: 0, z: 3 }, 0.1, ['distancia']],
    [{ x: 0, z: 2.9 }, 0.1, []],
    [{ x: -0.5, z: 2.5 }, 0.1, ['costado']],
    [{ x: 0.49, z: 2.5 }, 0.1, []],
    [easy, 0.8, ['moneda lejos']],
    [easy, 0.79, []],
  ])('from %o with the coin at %s m finds %o', (from, z, expected) => {
    expect(bonuses(from, { z })).toEqual(expected);
  });
});

describe('concentration', () => {
  it('starts open, closes, opens again and repeats', () => {
    expect(focusOpen(0)).toBeCloseTo(1, 6);
    expect(focusOpen(1.2)).toBeCloseTo(0, 6);
    expect(focusOpen(2.4)).toBeCloseTo(1, 6);
    expect(focusOpen(3.6)).toBeCloseTo(0, 6);
  });

  it('releases flat without spin when closed, with some margin, and keeps the chosen tilt', () => {
    for (const open of [0, 0.12]) {
      expect(launch(open, () => 1, 0.3)).toEqual({ steady: true, tilt: 0.3, spin: { x: 0, y: 0, z: 0 } });
    }
  });

  it('shakes more the more open it is', () => {
    const half = launch(0.5, () => 1);
    const full = launch(1, () => 1);
    expect(half.steady).toBe(false);
    expect(half.tilt).toBeGreaterThan(0);
    expect(full.tilt).toBeGreaterThan(half.tilt);
    expect(full.spin.y).toBeGreaterThan(half.spin.y);
  });
});

describe('pullPower', () => {
  it('cancels short or upward pulls and caps long ones', () => {
    expect(pullPower(-0.3)).toBe(0);
    expect(pullPower(0.03)).toBe(0);
    expect(pullPower(0.15)).toBeGreaterThan(0);
    expect(pullPower(0.9)).toBe(1);
  });
});

describe('sideAt', () => {
  it('throws from the side where the finger is, almost to the yard line', () => {
    expect(sideAt(0.5)).toBeCloseTo(0, 6);
    expect(sideAt(0.25)).toBeCloseTo(-sideAt(0.75), 6);
    expect(sideAt(0.75)).toBeGreaterThan(0.4);
    expect([sideAt(0), sideAt(1)]).toEqual([-1.9, 1.9]);
  });
});

describe('zoomAt', () => {
  const full = { zoom: 1, x: 0, y: 0, pan: 0 };
  const under = (v, ax, ay) => [v.x + ax / v.zoom, v.y + ay / v.zoom];

  it('keeps the point under the finger in place', () => {
    const v = zoomAt(full, 2, 0.3, 0.8);
    expect(v.zoom).toBe(2);
    expect(under(v, 0.3, 0.8)[0]).toBeCloseTo(0.3, 6);
    expect(under(v, 0.3, 0.8)[1]).toBeCloseTo(0.8, 6);
  });

  it('stays inside its limits and centres the scene when zoomed out', () => {
    expect(zoomAt(full, 100, 0.5, 0.5).zoom).toBe(5);
    const out = zoomAt(full, 0.01, 0, 0);
    expect(out.zoom).toBe(0.6);
    expect(out.x).toBeCloseTo((1 - 1 / 0.6) / 2, 6);
    const back = zoomAt(zoomAt(full, 4, 1, 1), 0.25, 0, 0);
    expect([back.zoom, back.x, back.y]).toEqual([1, 0, 0]);
  });
});

describe('panBy', () => {
  const full = { zoom: 1, x: 0, y: 0, pan: 0 };
  const left = (v) => v.x + v.pan;

  it('moves the view sideways at any zoom and comes back', () => {
    for (const zoom of [0.6, 1, 3]) {
      const v = zoomAt(full, zoom, 0.5, 0.5);
      const moved = panBy(v, 0.25);
      expect(left(moved)).toBeCloseTo(left(v) + 0.25, 6);
      expect(left(panBy(moved, -0.25))).toBeCloseTo(left(v), 6);
      expect(moved.zoom).toBe(zoom);
      expect(moved.y).toBe(v.y);
    }
  });

  it('stops before losing the yard and survives zooming', () => {
    expect(left(panBy(full, 9))).toBeCloseTo(0.8, 6);
    expect(left(panBy(full, -9))).toBeCloseTo(-0.8, 6);
    expect(zoomAt(panBy(full, 0.3), 1.4, 0.5, 0.5).pan).toBeCloseTo(0.3, 6);
  });
});

describe('swipePower', () => {
  // The same swipe, 0.5 play areas in 250 ms, sampled at different screen rates.
  const swipe = (ms) => {
    const trail = [];
    for (let t = 0; t < 250; t += ms) trail.push({ x: 0, y: 800 - 1.6 * t, t });
    return [...trail, { x: 0, y: 400, t: 250 }];
  };

  it.each([8, 16, 60, 120])('reads the same strength with samples every %s ms', (ms) => {
    expect(swipePower(swipe(ms), 800)).toBeCloseTo((2 - 0.4) / 7, 2);
  });

  it('leaves room above a natural flick and still reaches full strength', () => {
    // Half the play area in the given time.
    const flick = (ms) => swipePower([{ x: 0, y: 800, t: 0 }, { x: 0, y: 400, t: ms }], 800);
    expect(flick(400)).toBeLessThan(0.25);
    expect(flick(150)).toBeGreaterThan(0.3);
    expect(flick(150)).toBeLessThan(0.6);
    expect(flick(100)).toBeLessThan(0.8);
    expect(flick(60)).toBe(1);
  });

  it('aims where the finger leaves the screen, however few samples arrive', () => {
    const wallAt = ({ x, y }) => ({ x: x / 100, y: y / 400 });
    const start = { x: 0, y: 800, t: 0 };
    const end = { x: 50, y: 400, t: 250 };
    const middle = { x: 25, y: 600, t: 125 };
    const sparse = swipeThrow([start, end], 800, wallAt);
    expect(sparse).toEqual(swipeThrow([start, middle, end], 800, wallAt));
    expect(sparse.mark).toEqual({ x: 0.5, y: 1 });
    expect(swipeThrow([end, { ...start, t: 500 }], 800, wallAt)).toBe(null);
  });

  it('rejects a tap, a downward swipe and a finger that stopped before release', () => {
    expect(swipePower([{ x: 0, y: 5, t: 0 }, { x: 0, y: 5, t: 0 }], 800)).toBe(null);
    expect(swipePower([{ x: 0, y: 0, t: 0 }, { x: 0, y: 400, t: 200 }], 800)).toBe(null);
    expect(swipePower([...swipe(16), { x: 0, y: 400, t: 600 }], 800)).toBe(null);
  });
});

describe('physics', () => {
  beforeAll(initPhysics);
  const farRival = { p: { x: 2, y: 0.001, z: 3 }, q: { x: 0, y: 0, z: 0, w: 1 } };

  it.each([0, 0.5, 1])('preview matches the simulated flight at power %s', (power) => {
    const vel = aimedVelocity({ x: 0.3, y: 0.7 }, power);
    const table = createTable(farRival);
    table.throwCoin(vel);
    let worst = 0;
    for (let i = 1; !table.shot.wall && i < 480; i++) {
      table.step();
      if (table.shot.wall) break;
      const a = arcPoint(vel, i / table.hz);
      const b = table.coin.now.p;
      worst = Math.max(worst, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z));
    }
    expect(table.shot.wall).toBe(true);
    expect(worst).toBeLessThan(0.015);
  });

  it.each([[0.3, 0], [0.6, 0.4], [1, -1.2]])('skipping the wait keeps the outcome at power %s towards %s', (power, x) => {
    const play = (skip) => {
      const table = createTable(farRival);
      table.throwCoin(aimedVelocity({ x, y: 0.7 }, power));
      while (!table.shot.wall) table.step();
      let calls = 0;
      // In slices of 50 steps, as a slow phone would do it.
      while (!table.shot.done) skip ? finish(table, () => ++calls % 50 === 0) : table.step();
      const end = { shot: { ...table.shot }, coin: table.coin.now, rival: table.rival.now };
      table.free();
      return end;
    };
    expect(play(true)).toEqual(play(false));
  });

  it.each([[0, 0.12], [0.3, 0.2], [-0.4, 0.3], [0.5, 0.4], [-0.8, 0.55], [0.3, 0.7], [1.1, 0.95]])('pulling alone can win a coin in %s, %s', (x, z) => {
    const target = { p: { x, y: COIN.half, z }, q: { x: 0, y: 0, z: 0, w: 1 } };
    let wins = 0;
    for (let power = 0.025; power < 1; power += 0.05) {
      const table = createTable(target);
      table.throwCoin(aimedVelocity(autoMark(FROM, target.p), power));
      finish(table);
      wins += ['touch', 'cuarta'].includes(judge(table.shot));
      table.free();
    }
    expect(wins).toBeGreaterThanOrEqual(2); // of 20 strengths: neither impossible nor a single lucky one
  });

  it('brings a moved view back and keeps a chosen zoom', () => {
    let v = { zoom: 1.05, x: 0.03, y: 0.02, pan: 0.4 };
    for (let i = 0; i < 60; i++) v = settle(v, 0.15);
    expect(v).toEqual({ zoom: 1, x: 0, y: 0, pan: 0 });
    expect(settle(v, 0.15)).toBe(v);
    expect(settle({ zoom: 2, x: 0.3, y: 0.1, pan: 0.2 }, 1)).toEqual({ zoom: 2, x: 0.3, y: 0.1, pan: 0 });
  });

  it('lets the point be placed across the whole yard wall', () => {
    expect(MARK.x).toBeGreaterThanOrEqual(1.9);
    expect(MARK.minY).toBeLessThanOrEqual(0.05);
    expect(MARK.maxY).toBeGreaterThanOrEqual(2.2);
  });

  it.each([
    { x: -1, y: 0.5, z: 1.5 },
    { x: 1, y: 1.5, z: 3.5 },
    { x: -1.9, y: 1, z: 2.5 },
  ])('hits the marked point from a chosen place %o', (from) => {
    const mark = { x: 0.3, y: 0.7 };
    const table = createTable(farRival);
    table.throwCoin(aimedVelocity(mark, 0.5, from), from, 0.5);
    expect(table.coin.now.p.x).toBeCloseTo(from.x, 5);
    expect(table.coin.now.p.z).toBeCloseTo(from.z, 5);
    while (!table.shot.wall && !table.shot.done) table.step();
    expect(table.shot.wall).toBe(true);
    expect(Math.hypot(table.coin.prev.p.x - mark.x, table.coin.prev.p.y - mark.y)).toBeLessThan(0.04);
  });

  it('throws with the same strength from the front and from the side', () => {
    const flat = (from) => {
      const v = aimedVelocity({ x: 0, y: 0.5 }, 0.5, from);
      return Math.hypot(v.x, v.z);
    };
    expect(flat({ x: 1.9, y: 1, z: 2.5 })).toBeCloseTo(flat({ x: 0, y: 1, z: 2.5 }), 6);
  });

  it('comes back straight when closed and wanders when open', () => {
    let n = 777;
    const random = () => (n = (n * 48271) % 2147483647) / 2147483647;
    const drift = (open) => {
      const xs = Array.from({ length: 60 }, (_, i) => {
        const table = createTable(null);
        const { tilt, spin } = launch(open, random);
        table.throwCoin(aimedVelocity({ x: 0, y: 0.25 + i * 0.005 }, 0.1 + (i % 4) * 0.1), FROM, tilt, spin);
        while (!table.shot.done) table.step();
        const x = Math.abs(table.coin.now.p.x);
        table.free();
        return x;
      });
      return xs.sort((a, b) => a - b)[30];
    };
    expect(drift(0)).toBeLessThan(0.03);
    expect(drift(1)).toBeGreaterThan(0.08);
  }, 60000);

  it('slows a coin rolling on its edge as much as the floor says', () => {
    const table = createTable(null);
    const r = COIN.radius;
    table.throwCoin({ x: 1, y: 0, z: 0 }, { x: -1.5, y: r, z: 2 }, Math.PI / 2, { x: 0, y: 0, z: -1 / r });
    const run = (seconds) => {
      for (let i = 0; i < seconds * table.hz; i++) table.step();
      return table.coin.body.linvel().x;
    };
    const slowed = (run(0.25) - run(0.5)) / 0.5;
    table.free();
    // A rolling disk: two thirds of resistance times gravity.
    expect(slowed).toBeGreaterThan((2 / 3) * 0.02 * 9.81 * 0.8);
    expect(slowed).toBeLessThan((2 / 3) * 0.02 * 9.81 * 1.2);
  });

  it('gives the same result for the same shot', () => {
    const run = () => {
      const table = createTable(farRival);
      table.throwCoin(aimedVelocity({ x: 0.2, y: 0.5 }, 0.6));
      while (!table.shot.done) table.step();
      return JSON.stringify([table.shot, table.coin.now]);
    };
    expect(run()).toBe(run());
  });

  it('ends every shot from every place without crossing the wall or floor', () => {
    let n = 4242;
    const rival = rivalShot(() => (n = (n * 48271) % 2147483647) / 2147483647);
    for (let i = 0; i < 200; i++) {
      const u = (i % 20) / 19;
      const v = Math.floor(i / 20) / 9;
      const from = { x: ((i % 3) - 1) * 1.9, y: 0.5 + (i % 5) * 0.25, z: 1.5 + (i % 7) / 3 };
      const vel = aimedVelocity({ x: (v * 2 - 1) * MARK.x, y: MARK.minY + ((i % 11) / 10) * (MARK.maxY - MARK.minY) }, u, from);
      const table = createTable(rival);
      table.throwCoin(vel, from, (u - 0.5) * Math.PI);
      let steps = 0;
      while (!table.shot.done && steps++ < 20 * table.hz) table.step();
      expect(table.shot.done).toBe(true);
      expect(table.coin.now.p.y).toBeGreaterThan(-0.01);
      expect(table.coin.now.p.z).toBeGreaterThan(-0.01);
    }
  }, 60000);

  it('leaves the rival at rest inside the yard after a real shot', () => {
    for (let s = 1; s <= 10; s++) {
      let n = s * 7919;
      const rival = rivalShot(() => (n = (n * 48271) % 2147483647) / 2147483647);
      expect(Math.abs(rival.p.x)).toBeLessThan(0.6);
      expect(rival.p.z).toBeGreaterThan(0);
      expect(rival.p.z).toBeLessThan(FROM.z);
    }
  }, 60000);
});

import { bucket, cone, ball, cart } from './obstacles.js';

describe('yards', () => {
  function lowShot(o, clock, skip = false) {
    const table = createTable(null, { obstacles: [o] });
    table.throwCoin({ x: 0, y: 0, z: -4 }, { x: 0, y: 0.1, z: 1.25 }, 0, undefined, clock);
    if (skip) finish(table);
    else while (!table.shot.done) table.step();
    const result = { ...table.shot, p: table.coin.now.p };
    table.free();
    return result;
  }
  it.each([bucket, cone, ball, cart])('blocks a low shot before the wall: %s', make => {
    const result = lowShot(make(0, 1), 0);
    expect(result.invalid).toBe(true);
    expect(result.p.z).toBeGreaterThan(1);
  });
  it('hits the ball reproducibly only when it crosses the line', () => {
    const o = ball(0, 1);
    expect(lowShot(o, 0)).toEqual(lowShot(o, 0));
    expect(lowShot(o, o.move.period / 4).p.z).toBeLessThan(1);
  });
  it('skips the moving collision without changing the result', () => {
    expect(lowShot(ball(0, 1), 0, true)).toEqual(lowShot(ball(0, 1), 0));
  });
  beforeAll(initPhysics);
  function run(options) {
    const t = createTable(null, options);
    t.throwCoin(aimedVelocity({ x: 0, y: 0.35 }, 0.4));
    while (!t.shot.done) t.step();
    const result = { ...t.shot, p: t.coin.now.p };
    t.free();
    return result;
  }
  it('keeps barrio as the default and changes the other floors', () => {
    expect(run()).toEqual(run({ yard: 'barrio' }));
    expect(new Set(['barrio','escuela','pulperia','estacion','playa'].map(yard => run({ yard }).p.z)).size).toBe(5);
  });
  it('cannot cross a tall box before the wall', () => {
    const shot = run({ obstacles: [{ x: 0, z: 1, w: 1, h: 2, d: 0.2 }] });
    expect(shot.invalid).toBe(true);
    expect(shot.p.z).toBeGreaterThan(1.1);
  });
  it('can bounce off a low box after the wall', () => {
    const shot = run({ obstacles: [{ x: 0, z: 0.5, w: 1, h: 0.3, d: 0.1 }] });
    expect(shot.invalid).toBe(false);
    expect(shot.p.z).toBeLessThan(0.45);
  });
});
