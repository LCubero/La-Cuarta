// Coin table using the recipe measured in docs/investigacion-fisica.md.
import RAPIER from '@dimforge/rapier3d-compat';
import { COIN, FROM, G, TILT, aimedVelocity, launch } from './shot.js';

import { obstacleAt } from './obstacles.js';
import { YARDS } from './yards.js';

const HZ = 240;
const FRICTION = 0.4;
const BOUNCE = 0.45;
const ROUND = 0.9 * COIN.half;
const LIMIT_S = 15;
export const YARD = { x: 2, z: 4 };

export const initPhysics = () => RAPIER.init();

const pose = (body) => {
  const p = body.translation();
  const q = body.rotation();
  return { p: { x: p.x, y: p.y, z: p.z }, q: { x: q.x, y: q.y, z: q.z, w: q.w } };
};
const len = (v) => Math.hypot(v.x, v.y, v.z);

/** One attempt: a fresh world, an optional resting rival and one thrown coin. */
export function createTable(rivalPose, { yard = 'barrio', obstacles = [] } = {}) {
  const materials = YARDS[yard];
  const world = new RAPIER.World({ x: 0, y: -G, z: 0 });
  world.timestep = 1 / HZ;
  world.numSolverIterations = 8; // with the default 4, coins kept rolling on edge that finer steps let fall
  const queue = new RAPIER.EventQueue(true);

  const fixed = (hx, hy, hz, x, y, z, material) =>
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(material.friction).setRestitution(material.bounce),
    );
  const floor = fixed(6, 0.5, 6, 0, -0.5, 4, materials.floor);
  const wall = fixed(6, 3, 0.5, 0, 2, -0.5, materials.wall);
  const movers = [];
  let clock = 0;
  for (const o of obstacles) {
    const { shape, x, z, w, h, d } = o;
    if (!shape && !o.move) {
      fixed(w / 2, h / 2, d / 2, x, h / 2, z, materials.wall);
      continue;
    }
    const desc = shape === 'ball' ? RAPIER.ColliderDesc.ball(w / 2)
      : shape === 'cone' ? RAPIER.ColliderDesc.cone(h / 2, w / 2)
      : shape ? RAPIER.ColliderDesc.cylinder(h / 2, w / 2)
      : RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2);
    desc.setFriction(materials.wall.friction).setRestitution(materials.wall.bounce);
    if (o.move) {
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
      world.createCollider(desc, body);
      movers.push({ o, body });
    } else world.createCollider(desc.setTranslation(x, h / 2, z));
  }

  const addCoin = ({ p, q }) => {
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation(q).setCcdEnabled(true),
    );
    const collider = world.createCollider(
      RAPIER.ColliderDesc.roundCylinder(COIN.half - ROUND, COIN.radius - ROUND, ROUND)
        .setDensity(COIN.density)
        .setFriction(FRICTION)
        .setRestitution(BOUNCE)
        .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS),
      body,
    );
    const now = pose(body);
    return { body, collider, prev: now, now };
  };

  const rival = rivalPose ? addCoin(rivalPose) : null;
  const shot = { wall: false, invalid: false, touch: false, left: false, stopped: false, done: false, gap: Infinity, time: 0 };
  let coin = null;
  let still = 0;

  return {
    hz: HZ,
    rival,
    shot,
    get coin() {
      return coin;
    },
    throwCoin(vel, from = FROM, tilt = TILT, spin = { x: 0, y: 0, z: 0 }, start = 0) {
      clock = start;
      shot.speed = Math.hypot(vel.x, vel.z);
      shot.peak = from.y;
      for (const { o, body } of movers) body.setTranslation(obstacleAt(o, clock), true);
      coin = addCoin({ p: from, q: { x: Math.sin(tilt / 2), y: 0, z: 0, w: Math.cos(tilt / 2) } });
      coin.body.setLinvel(vel, true);
      coin.body.setAngvel(spin, true);
    },
    step() {
      if (!coin || shot.done) return;
      shot.time += 1 / HZ;
      for (const { o, body } of movers) {
        body.setNextKinematicTranslation(obstacleAt(o, clock + shot.time));
      }
      world.step(queue);

      // Rolling resistance while the coin touches the floor.
      let onFloor = false;
      world.contactPair(coin.collider, floor, (m) => {
        onFloor ||= m.numContacts() > 0 && m.contactDist(0) < 0.0005;
      });
      const w = coin.body.angvel();
      const wl = len(w);
      if (onFloor && wl > 0) {
        // Torque over inertia of a disk: 2 * resistance * g / radius.
        const k = Math.max(0, 1 - (2 * materials.floor.roll * G) / (COIN.radius * wl * HZ));
        coin.body.setAngvel({ x: w.x * k, y: w.y * k, z: w.z * k }, false);
      }

      queue.drainCollisionEvents((a, b, started) => {
        const pair = [a, b];
        if (!started || !pair.includes(coin.collider.handle)) return;
        if (pair.includes(wall.handle)) shot.wall = true;
        else if (!shot.wall) shot.invalid = true;
        else if (rival && pair.includes(rival.collider.handle)) shot.touch = true;
      });

      for (const c of rival ? [coin, rival] : [coin]) {
        c.prev = c.now;
        c.now = pose(c.body);
      }
      const { p } = coin.now;
      shot.peak = Math.max(shot.peak, p.y);
      if (rival) {
        const r = rival.now.p;
        shot.gap = Math.max(0, Math.hypot(p.x - r.x, p.z - r.z) - 2 * COIN.radius);
      }
      shot.left = Math.abs(p.x) > YARD.x || p.z > YARD.z;
      const quiet = (c) => c.body.isSleeping() || (len(c.body.linvel()) < 0.005 && len(c.body.angvel()) < 0.3);
      still = quiet(coin) && (!rival || quiet(rival)) ? still + 1 : 0;
      shot.stopped = still >= HZ / 4;
      shot.done = shot.left || shot.stopped || shot.time >= LIMIT_S;
    },
    free() {
      queue.free();
      world.free();
    },
  };
}

/** Runs the throw to its end with the same steps, so skipping never changes the outcome. */
export function finish(table, late = () => false) {
  while (!table.shot.done && !late()) table.step();
}

/** The virtual partner leaves its coin with a real shot of the same physics. */
export function rivalShot(random, options) {
  for (let i = 0; i < 60; i++) {
    const table = createTable(null, options);
    const { tilt, spin } = launch(random(), random);
    table.throwCoin(aimedVelocity({ x: random() * 0.7 - 0.35, y: 0.2 + random() * 0.7 }, random() * 0.6), FROM, tilt, spin);
    finish(table);
    const { shot, coin } = table;
    table.free();
    const { p } = coin.now;
    if (shot.wall && !shot.invalid && shot.stopped && Math.abs(p.x) < 0.45 && p.z < 1.2) return coin.now;
  }
  throw new Error('The partner found no valid shot');
}
