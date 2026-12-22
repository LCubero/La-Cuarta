// Research bench: real-scale coin thrown at a wall with Rapier. Not game code.
// Usage: node research/physics/bench.mjs [shots] [filter]
import RAPIER from '@dimforge/rapier3d-compat';

await RAPIER.init();

const COIN = { radius: 0.01375, half: 0.001, density: 7800 }; // 27.5 mm wide; 2 mm thick and steel are assumptions
const G = 9.81;
const LIMIT_S = 15;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Wall face is the plane z = 0; the yard is z > 0; the floor is y = 0.
function randomShot(seed, fast = 1) {
  const r = rng(seed);
  const range = (a, b) => a + (b - a) * r();
  const dist = range(1.5, 4);
  const from = { x: 0, y: range(0.8, 1.3), z: dist };
  const aim = { x: range(-0.4, 0.4), y: range(0.15, 1.2) };
  const speed = range(4, 9) * fast;
  const flight = dist / speed;
  return {
    from,
    vel: { x: aim.x / flight, y: (aim.y - from.y) / flight + 0.5 * G * flight, z: -speed },
    tilt: range(-0.6, 0.6),
    spin: { x: range(-25, 25), y: range(-25, 25), z: range(-10, 10) },
    rival: { x: range(-0.3, 0.3), z: range(0.1, 1.5) },
  };
}

const k = (c) => c.scale ?? 1;
const mul = (v, s) => ({ x: v.x * s, y: v.y * s, z: v.z * s });

function makeWorld(c) {
  const world = new RAPIER.World({ x: 0, y: -G * k(c), z: 0 });
  world.timestep = 1 / c.hz;
  world.lengthUnit = c.unit * k(c);
  if (c.contactHz) world.integrationParameters.contact_natural_frequency = c.contactHz;
  world.numSolverIterations = c.iters ?? 4;
  if (c.predict) world.integrationParameters.normalizedPredictionDistance = c.predict / c.unit;
  if (c.substeps) world.maxCcdSubsteps = c.substeps;
  const fixed = (hx, hy, hz, x, y, z) =>
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(hx * k(c), hy * k(c), hz * k(c)).setTranslation(x * k(c), y * k(c), z * k(c)).setFriction(c.friction).setRestitution(c.bounce),
    );
  const floor = fixed(6, 0.5, 6, 0, -0.5, 4);
  const wall = fixed(6, 3, 0.5, 0, 2, -0.5);
  return { world, floor, wall };
}

function coinShape(c, radius, half) {
  const b = c.round * half;
  return b > 0
    ? RAPIER.ColliderDesc.roundCylinder(half - b, radius - b, b)
    : RAPIER.ColliderDesc.cylinder(half, radius);
}

function addCoin(world, c, pos, rot) {
  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(pos.x * k(c), pos.y * k(c), pos.z * k(c))
      .setRotation(rot)
      .setLinearDamping(c.linDamp ?? 0)
      .setAngularDamping(c.angDamp ?? 0)
      .setCcdEnabled(c.ccd ?? true)
      .setSoftCcdPrediction((c.soft ?? 0) * k(c)),
  );
  const { density } = COIN;
  const radius = COIN.radius * k(c);
  const half = COIN.half * k(c);
  const desc = coinShape(c, radius, half);
  const collider = world.createCollider(
    desc.setDensity(density).setFriction(c.friction).setRestitution(c.bounce)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS),
    body,
  );
  return { body, collider };
}

const axisY = (q) => 1 - 2 * (q.x * q.x + q.z * q.z);
const len = (v) => Math.hypot(v.x, v.y, v.z);

function simulate(c, seed) {
  const s = randomShot(seed, c.fast);
  const { world, wall, floor } = makeWorld(c);
  const rival = addCoin(world, c, { x: s.rival.x, y: COIN.half, z: s.rival.z }, { x: 0, y: 0, z: 0, w: 1 });
  const coin = addCoin(world, c, s.from, { x: Math.sin(s.tilt / 2), y: 0, z: 0, w: Math.cos(s.tilt / 2) });
  coin.body.setLinvel(mul(s.vel, k(c)), true);
  coin.body.setAngvel(s.spin, true);

  const queue = new RAPIER.EventQueue(true);
  const out = { wall: false, floorFirst: false, touch: false, sink: 0, through: false, settle: null, bounces: 0 };
  let still = 0;
  const steps = LIMIT_S * c.hz;
  let i = 0;
  for (; i < steps; i++) {
    world.step(queue);
    if (c.roll) {
      // Rolling resistance: a constant torque opposing spin while the coin touches the floor.
      let on = false;
      world.contactPair(coin.collider, floor, (m) => { on ||= m.numContacts() > 0 && m.contactDist(0) < 0.0005 * k(c); });
      const w = coin.body.angvel();
      const wl = len(w);
      if (on && wl > 0) coin.body.setAngvel(mul(w, Math.max(0, 1 - (c.roll * G) / (COIN.radius * wl * c.hz))), false);
    }
    queue.drainCollisionEvents((a, b, started) => {
      if (!started) return;
      const pair = [a, b];
      if (!pair.includes(coin.collider.handle)) return;
      if (pair.includes(wall.handle)) out.wall = true;
      if (pair.includes(floor.handle)) {
        out.bounces++;
        if (!out.wall) out.floorFirst = true;
      }
      if (pair.includes(rival.collider.handle) && out.wall) out.touch = true;
    });
    const p = mul(coin.body.translation(), 1 / k(c));
    const ny = Math.abs(axisY(coin.body.rotation()));
    const low = p.y - (COIN.radius * Math.sqrt(Math.max(0, 1 - ny * ny)) + COIN.half * ny);
    out.sink = Math.max(out.sink, -low);
    // The test floor is 12 m wide: rolling off its edge is leaving the yard, not tunneling.
    if (Math.abs(p.x) > 5.9 || p.z > 9.9) { out.left = true; break; }
    if (p.y < -0.01 || p.z < -0.01) { out.through = p.y < -0.01 ? 'floor' : 'wall'; break; }
    const slow = len(coin.body.linvel()) / k(c) < 0.005 && len(coin.body.angvel()) < 0.3;
    still = slow || coin.body.isSleeping() ? still + 1 : 0;
    if (still >= 0.25 * c.hz) { out.settle = (i + 1) / c.hz - 0.25; break; }
  }
  const p = mul(coin.body.translation(), 1 / k(c));
  const q = coin.body.rotation();
  const tilt = (Math.acos(Math.min(1, Math.abs(axisY(q)))) * 180) / Math.PI;
  Object.assign(out, { z: p.z, x: p.x, tilt, simS: i / c.hz, spinEnd: len(coin.body.angvel()) });
  out.key = [p.x, p.y, p.z, q.x, q.y, q.z, q.w].join();
  queue.free();
  world.free();
  return out;
}

const pct = (v, n) => ((100 * v) / n).toFixed(1) + '%';
const quant = (arr, q) => {
  const a = [...arr].sort((x, y) => x - y);
  return a.length ? a[Math.min(a.length - 1, Math.floor(q * a.length))] : NaN;
};

const base = { hz: 240, unit: 1, roll: 0.02, round: 0.9, friction: 0.4, bounce: 0.45 };
const CONFIGS = {
  '120Hz': { hz: 120 },
  '240Hz': {},
  '120Hz fast x1.6': { hz: 120, fast: 1.6 },
  '240Hz fast x1.6': { fast: 1.6 },
  '240Hz sharp rim': { round: 0 },
  '240Hz unit .03': { unit: 0.03 },
};

const shots = Number(process.argv[2] ?? 200);
const filter = process.argv[3];
const rows = {};
for (const [name, over] of Object.entries(CONFIGS)) {
  if (filter && !name.includes(filter)) continue;
  const c = { ...base, ...over };
  const t0 = performance.now();
  const res = Array.from({ length: shots }, (_, i) => simulate(c, i + 1));
  const ms = performance.now() - t0;
  const settled = res.filter((r) => r.settle !== null);
  rows[name] = {
    through: res.filter((r) => r.through).length,
    byWall: res.filter((r) => r.through === 'wall').length,
    left: res.filter((r) => r.left).length,
    noStop: res.filter((r) => !r.through && !r.left && r.settle === null).length,
    edge: pct(settled.filter((r) => r.tilt > 45).length, shots),
    leaning: settled.filter((r) => r.tilt > 3 && r.tilt <= 45).length,
    settle50: quant(settled.map((r) => r.settle), 0.5).toFixed(2),
    settle95: quant(settled.map((r) => r.settle), 0.95).toFixed(2),
    sinkMm95: (quant(res.map((r) => r.sink), 0.95) * 1000).toFixed(2),
    wallCm50: (quant(settled.map((r) => r.z), 0.5) * 100).toFixed(0),
    noWall: res.filter((r) => !r.wall).length,
    touch: res.filter((r) => r.touch).length,
    msPerSimS: (ms / res.reduce((a, r) => a + r.simS, 0)).toFixed(2),
  };
}
console.table(rows);

const again = [1, 2, 3, 4, 5].every((s) => simulate(base, s).key === simulate(base, s).key);
console.log('repeatable in this process:', again);
