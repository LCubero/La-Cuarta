import { t, locale } from './i18n.js';
// Things that only help to read the throw. They never touch the physics.
import * as THREE from 'three';

import { drift, camera, mine, theirs, scene } from './scene.js';
import { COIN, CUARTA, MARK } from './shot.js';
import { paint, decorate, motes, soles, trailColors, trailStamp, trailWidth } from './textures.js';

// One mesh, one transparent pass. Each segment is either a strip or a stamp.
const TRAIL = { life: 0.36, points: 48 };
const maps = new Map(Object.keys(trailColors).map(id => [id, paint(64, g => trailStamp(g, id))]));
const ribbon = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({
  map: maps.get('hielo'), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
}));
ribbon.material.forceSinglePass = true;
{
  const index = [], uv = [];
  for (let i = 0; i < TRAIL.points; i++) {
    const a = i * 4;
    index.push(a, a+1, a+2, a+1, a+3, a+2);
    uv.push(0,0, 0,1, 1,0, 1,1);
  }
  ribbon.geometry.setIndex(index);
  ribbon.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  ribbon.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL.points * 12), 3));
  ribbon.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRAIL.points * 16), 4));
  ribbon.frustumCulled = false;
  ribbon.visible = false;
}
scene.add(ribbon);
const path = Array.from({ length: TRAIL.points }, () => ({ p: new THREE.Vector3(), age: 0 }));
let pathLength = 0;
const along = new THREE.Vector3();
const across = new THREE.Vector3();
const corner = new THREE.Vector3();

export function prepareTrails(renderer) {
  for (const map of maps.values()) renderer.initTexture(map);
  for (const map of prints.values()) renderer.initTexture(map);
  ribbon.visible = true;
  renderer.compile(scene, camera);
  ribbon.visible = false;
}

export function showTrail(id, dt = 0, height = 1) {
  ribbon.visible = false;
  if (!id) {
    pathLength = 0;
    return;
  }
  const newest = path.pop();
  newest.p.copy(mine.position);
  newest.age = 0;
  path.unshift(newest);
  pathLength = Math.min(pathLength + 1, TRAIL.points);
  for (let i = 1; i < pathLength; i++) {
    if ((path[i].age += dt) >= TRAIL.life) pathLength = i;
  }
  if (pathLength < 3) return;
  ribbon.material.map = maps.get(id);
  const { position, color } = ribbon.geometry.attributes;
  const pixel = 2 / (camera.projectionMatrix.elements[5] * height);
  let gone = 0, quads = 0, last = 0;
  for (let i = 0; i < pathLength; i++) {
    const { p, age } = path[i];
    if (i) gone += p.distanceTo(path[i - 1].p);
    const left = 1 - age / TRAIL.life;
    const unit = pixel * camera.position.distanceTo(p);
    const half = Math.max(COIN.radius, 4 * unit);
    if (motes[id]) {
      const radius = Math.max(half, 12 * unit) * (.6 + left * .4);
      if (gone - last < radius * 2.1) continue;
      last = gone;
      across.setFromMatrixColumn(camera.matrixWorld, 0);
      along.setFromMatrixColumn(camera.matrixWorld, 1);
      for (let j = 0; j < 4; j++) {
        const at = quads * 4 + j;
        corner.copy(p).addScaledVector(across, (j < 2 ? -1 : 1) * radius)
          .addScaledVector(along, ((j % 2 ? 1 : -1) + (quads % 2 ? .38 : -.38)) * radius);
        position.setXYZ(at, corner.x, corner.y, corner.z);
        color.setXYZW(at, 1, 1, 1, .95 * Math.sqrt(left));
      }
      quads++;
    } else {
      along.subVectors(path[Math.max(i - 1, 0)].p, path[Math.min(i + 1, pathLength - 1)].p);
      across.subVectors(camera.position, p).cross(along).normalize();
      const width = trailWidth(id, gone, left);
      const alpha = .7 * left * Math.min(1, Math.max(0, gone / COIN.radius - .8));
      for (let j = 0; j < 2; j++) {
        corner.copy(p).addScaledVector(across, (j ? 1 : -1) * half * width * (.25 + .75 * left));
        // Each endpoint is also the next segment's start.
        for (let at = i * 4 + j; at >= i * 4 - 2 && at >= 0; at -= 2) {
          position.setXYZ(at, corner.x, corner.y, corner.z);
          color.setXYZW(at, 1, 1, 1, alpha);
        }
      }
      quads = i;
    }
  }
  position.needsUpdate = color.needsUpdate = true;
  ribbon.geometry.setDrawRange(0, quads * 6);
  ribbon.visible = quads > 0;
}

/** From afar a coin is a few pixels wide: the one to reach is drawn larger while aiming. The physics never knows. */
export function magnify(mesh, on, height, blend) {
  const depth = -along.copy(mesh.position).applyMatrix4(camera.matrixWorldInverse).z;
  const pixels = COIN.radius * camera.projectionMatrix.elements[5] * height / depth;
  const goal = on ? Math.min(Math.max(20 / pixels, 1), 6) : 1;
  const size = mesh.scale.x + (goal - mesh.scale.x) * blend;
  mesh.scale.setScalar(size);
  mesh.position.y *= size; // still resting on the floor
}

function chalk(size, draw) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({
    map: paint(512, draw), transparent: true, depthWrite: false,
  }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.0004;
  return mesh;
}

let beat = 0;

/** Chalk footprints where the player stands. The caller sets position.x and position.z. */
export const feet = new THREE.Group();
feet.add(chalk(0.512, (g) => {
  for (const side of [-1, 1]) {
    g.save();
    g.translate(256 + side * 123, 256);
    g.scale(side, 1);
    g.rotate(0.13);
    g.strokeStyle = '#fffdf3';
    g.fillStyle = '#102e5066';
    g.lineWidth = 7;
    const sole = new Path2D('M-39 42 C-24 -3 -70 -32 -49 -102 C-34 -158 37 -139 50 -65 Q59 -20 34 42 Z M-39 61 H34 Q48 135 -3 135 Q-51 135 -39 61 Z');
    g.fill(sole);
    g.stroke(sole);
    g.strokeStyle = '#fffdf3bb';
    for (let y = -85; y <= 95; y += 30) {
      if (y === 35 || y === 65) continue;
      g.stroke(new Path2D('M-26 ' + y + ' l24 12 24 -12'));
    }
    g.restore();
  }
}));
// Four arrows around something the player can move: they are there only while it can move, and only towards where it can.
const arrows = (parent, dx, dz) => [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([x, z]) => {
  const way = chalk(0.17, (g) => {
    g.translate(256, 256);
    g.rotate(Math.atan2(z, x));
    g.lineJoin = 'round';
    g.lineWidth = 56;
    g.strokeStyle = '#071f39';
    g.fillStyle = '#ffce38';
    const tip = new Path2D('M-110 -170 L150 0 L-110 170 Z');
    g.stroke(tip);
    g.fill(tip);
  });
  way.position.x = x * dx;
  way.position.z = z * dz;
  parent.add(way);
  return way;
});
function showArrows(ways, open, calm) {
  ways.forEach((way, i) => {
    way.visible = open[i];
    way.material.opacity = calm ? 1 : 0.86 + 0.14 * Math.sin(beat * 4);
  });
}
const prints = new Map([[null, feet.children[0].material.map]]);
/** spare: the other pair in this game, kept ready so changing turns paints nothing. */
export function wearFootprint(id, spare = null) {
  if (!prints.has(id) && (id === 'arena' || id === 'sandalias' || Object.hasOwn(soles, id))) {
    // Only keep the pairs in this game and the original chalk in GPU memory.
    for (const [key, texture] of prints) {
      if (key && key !== spare) {
        texture.dispose();
        prints.delete(key);
      }
    }
    prints.set(id, paint(512, g => decorate(g, id)));
  }
  feet.children[0].material.map = prints.get(id) ?? prints.get(null);
}

const ways = arrows(feet, 0.36, 0.27);
const wall = new THREE.Group();
wall.rotation.x = Math.PI / 2; // the same arrows, standing on the wall
wall.position.z = 0.003;
const wallWays = arrows(wall, 0.2, 0.2);
scene.add(wall);

/** Arrows around the wall point. free: the player can move it now. */
export function showAim(free, { x, y }, calm) {
  wall.position.x = x;
  wall.position.y = y;
  showArrows(wallWays, [x > -MARK.x, x < MARK.x, y < MARK.maxY, y > 0.3].map((room) => free && room), calm);
}

/** free: the feet can move. deep: also towards the wall. busy: a throw has begun, so the arrows step aside. */
export function showSteps(free, deep, busy, calm) {
  const { material } = feet.children[0];
  material.color.set(free ? '#ffffff' : '#8f9a97');
  material.opacity = free ? 1 : 0.6;
  const open = free && !busy;
  showArrows(ways, [open, open, open && deep, open && deep], calm);
}
scene.add(feet);

/** Lights the floor around the coin to reach, which is only a few pixels wide from afar. The caller sets position. */
export const pointer = new THREE.Group();
const target = chalk(2 * (CUARTA + COIN.radius), (g) => {
  // One red and white ring as wide as a cuarta. Its dark middle lets a pale coin stand out on any floor.
  for (const [color, r] of [['#fffdf3', 256], ['#e5322b', 236], ['#fffdf3', 186]]) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(256, 256, r, 0, 2 * Math.PI);
    g.fill();
  }
  g.globalCompositeOperation = 'destination-out';
  g.beginPath();
  g.arc(256, 256, 166, 0, 2 * Math.PI);
  g.fill();
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#0d4456b0';
  g.fill();
});
pointer.add(target);
scene.add(pointer);

// Invert the asymmetric projection at a chosen camera-space depth.
function inView(object, view, x, y, depth) {
  const p = view.projectionMatrix.elements;
  object.position.set((x + p[8]) / p[0], (y + p[9]) / p[5], -1)
    .multiplyScalar(depth).applyQuaternion(view.quaternion).add(view.position);
  object.quaternion.copy(view.quaternion);
}

/** Show a coin mesh in the player's hand, low in the camera view. power (0 to 1) pulls it back. */
export function holdCoin(mesh, camera, power) {
  const p = camera.projectionMatrix.elements;
  const depth = COIN.radius * Math.max(p[0], p[5]) / (0.128 + power * 0.028);
  inView(mesh, camera, 0, -0.68 - power * 0.09, depth);
  mesh.rotateX(0.56).rotateY(-0.14);
}

const count = 48;
const dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1),
  new THREE.MeshBasicMaterial({ color: '#ffdfa5', transparent: true, opacity: 0.68, depthWrite: false }), count);
dust.frustumCulled = false;
dust.visible = false;
scene.add(dust);
const grain = () => ({ position: new THREE.Vector3(), velocity: new THREE.Vector3(), life: 0 });
const grains = Array.from({ length: count }, grain);
const matrix = new THREE.Matrix4();
let next = 0;

/** Dust where a coin hits. point {x, y, z}; surface 'wall' or 'floor'; speed in m/s. */
export function puff(point, surface, speed) {
  if (speed < 0.85) return;
  const strength = Math.min(speed / 7, 1);
  for (let i = 0; i < 3 + strength * 15; i++) {
    const grain = grains[next];
    next = (next + 1) % count;
    grain.life = 0.14 + Math.random() * 0.16;
    grain.position.copy(point);
    const side = Math.random() - 0.5;
    const out = 0.15 + Math.random() * 0.48;
    grain.velocity.set(Math.random() - 0.5, surface === 'wall' ? side : out, surface === 'wall' ? out : side)
      .multiplyScalar(0.48 + strength);
  }
}

// The moment to look forward to: a flash, a wave on the floor and golden glints where the coins meet.
const flash = new THREE.Sprite(new THREE.SpriteMaterial({
  map: paint(256, (g) => {
    g.translate(128, 128);
    const glow = g.createRadialGradient(0, 0, 0, 0, 0, 120);
    glow.addColorStop(0, '#fffdf0');
    glow.addColorStop(0.25, '#ffe58ae6');
    glow.addColorStop(1, '#ffb93800');
    g.fillStyle = glow;
    for (let i = 0; i < 8; i++) {
      g.rotate(Math.PI / 4);
      const long = i % 2 ? 70 : 122;
      g.fill(new Path2D(`M-13 0 L0 -${long} L13 0 L0 13 Z`));
    }
  }),
  transparent: true, depthTest: false, depthWrite: false,
}));
flash.renderOrder = 4;
const wave = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 48),
  new THREE.MeshBasicMaterial({ color: '#fff0b8', transparent: true, depthWrite: false }));
wave.rotation.x = -Math.PI / 2;
const glints = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),
  new THREE.MeshBasicMaterial({ color: '#ffd75e' }), 18);
glints.frustumCulled = false;
const shards = Array.from({ length: 18 }, grain);
scene.add(flash, wave, glints);
const CLASH_S = 0.5;
let clashed = CLASH_S;

/** point: where the two coins meet. calm: only the flash, without movement. */
export function clash(point, calm) {
  clashed = 0;
  flash.position.set(point.x, point.y + 0.01, point.z);
  wave.position.set(point.x, 0.0018, point.z);
  for (const [i, shard] of shards.entries()) {
    const angle = (i / shards.length) * 2 * Math.PI + Math.random() * 0.3;
    const out = 0.25 + Math.random() * 0.45;
    shard.life = calm ? 0 : 0.28 + Math.random() * 0.22;
    shard.position.copy(flash.position);
    shard.velocity.set(Math.cos(angle) * out, 0.5 + Math.random() * 0.7, Math.sin(angle) * out);
  }
}

function drawClash(dt, calm) {
  clashed = Math.min(CLASH_S, clashed + dt);
  const t = clashed / CLASH_S;
  flash.visible = t < 1;
  wave.visible = t < 1 && !calm;
  flash.scale.setScalar(calm ? 0.3 : 0.1 + 0.14 * Math.sin(Math.PI * Math.min(1, t * 1.6 + 0.2)));
  flash.material.opacity = (1 - t) ** 1.5;
  wave.scale.setScalar(0.02 + 0.17 * (1 - (1 - t) ** 3));
  wave.material.opacity = 0.9 * (1 - t);
  drawGrains(shards, glints, dt, calm, 0.012);
}

const ruler = new THREE.Group();
// The two tips are at (56,256) and (456,256), 400 texels apart.
const hand = chalk(CUARTA * 512 / 400, (g) => {
  const outline = new Path2D('M56 256 Q56 230 91 243 L168 270 Q187 276 179 249 L121 111 C112 81 145 74 157 99 L218 213 Q227 227 228 205 L218 53 C216 21 256 20 258 52 L273 202 Q277 219 284 202 L326 85 C336 58 369 71 362 99 L330 246 Q327 264 345 258 L430 239 Q456 232 456 256 Q456 269 439 277 L364 327 Q317 360 312 416 Q251 436 190 416 Q184 373 124 332 L69 281 Q56 270 56 256 Z');
  g.fillStyle = '#fffdf32b';
  g.fill(outline);
  g.lineJoin = 'round';
  g.strokeStyle = '#fffdf3';
  g.lineWidth = 6;
  g.stroke(outline);
  g.lineWidth = 3;
  g.setLineDash([10, 9]);
  g.stroke(new Path2D('M56 256 H456'));
});
const tail = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.0025),
  new THREE.MeshBasicMaterial({ color: '#fffdf3', transparent: true, depthWrite: false }));
tail.rotation.x = -Math.PI / 2;
const tag = new THREE.Sprite(new THREE.SpriteMaterial({
  map: paint(512, (g) => { g.canvas.height = 112; }), depthTest: false, depthWrite: false,
}));
tag.renderOrder = 5;
ruler.add(hand, tail);
scene.add(ruler, tag);
ruler.visible = tag.visible = false;
let reveal = 0;

/** Lay an open 20 cm hand from the edge of coin a towards coin b, with the gap (metres) labelled in cm. null hides it. */
export function measure(a, b, gap, touched) {
  tag.visible = a != null && b != null && gap != null;
  ruler.visible = tag.visible && !touched; // coins that touched have won, wherever they stop
  if (!tag.visible) return;
  reveal = 0;
  const angle = Math.atan2(b.z - a.z, b.x - a.x);
  const start = COIN.radius + CUARTA / 2;
  ruler.position.set(a.x + start * Math.cos(angle), 0.0002, a.z + start * Math.sin(angle));
  ruler.rotation.y = -angle;
  hand.scale.y = ruler.position.z < 0.12 && Math.cos(angle) > 0 ? -1 : 1;
  tail.visible = gap > CUARTA;
  tail.scale.x = gap - CUARTA;
  tail.position.x = gap / 2;

  const win = touched || gap <= CUARTA + 1e-9;
  const map = tag.material.map;
  const g = map.image.getContext('2d');
  g.clearRect(0, 0, 512, 112);
  g.fillStyle = win ? '#126455' : '#102e50';
  g.beginPath();
  g.roundRect(0, 0, 512, 112, 56);
  g.fill();
  g.fillStyle = '#fff8df';
  g.font = '700 62px B, sans-serif';
  g.textAlign = 'center';
  const distance = (gap * 100).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  g.fillText(touched ? t('¡Se tocaron!') : win ? t`¡Cuarta! ${distance} cm` : t`Lejos · ${distance} cm`, 256, 73, 458);
  map.needsUpdate = true;
}

const burst = new THREE.InstancedMesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({
  transparent: true, depthWrite: false, depthTest: false,
  map: paint(128, g => {
    const star = new Path2D('M64 9L80 45L119 49L90 77L98 115L64 95L30 115L38 77L9 49L48 45Z');
    g.lineJoin = 'round';
    g.lineWidth = 11;
    g.strokeStyle = '#873711';
    g.stroke(star);
    g.fillStyle = '#ffce38';
    g.fill(star);
    g.fillStyle = '#fffbe3';
    g.fill(new Path2D('M64 25L68 55L98 60L69 66L64 91L59 66L30 60L59 55Z'));
  }),
}), 15);
burst.visible = burst.frustumCulled = false;
burst.renderOrder = 3;
scene.add(burst);
const origin = new THREE.Vector3();
const center = new THREE.Vector3();
const coins = [mine, theirs].map(coin => ({ coin, pos: new THREE.Vector3(), radius: 0 }));
const spark = new THREE.Object3D();
let elapsed = 1, amount = 0;

export function celebrate(point, big) {
  origin.copy(point);
  amount = big ? 15 : 7;
  elapsed = 0;
}

function stars(dt, calm) {
  if (elapsed >= 1) return;
  elapsed = Math.min(1, elapsed + dt / (calm ? 0.45 : 0.85));
  burst.visible = elapsed < 1;
  if (!burst.visible) return;
  camera.updateMatrixWorld();
  center.copy(origin).project(camera);
  const w = Math.min(1, 1 / camera.aspect), h = w * camera.aspect;
  const t = calm ? 0.35 : elapsed;
  for (const item of coins) {
    item.pos.copy(item.coin.position).project(camera);
    item.radius = COIN.radius * camera.projectionMatrix.elements[5] / (h * camera.position.distanceTo(item.coin.position));
  }
  burst.count = 0;
  for (let i = 0; i < (calm ? 3 : amount); i++) {
    const angle = (i / (calm ? 2 : amount - 1) - 0.5) * (calm ? 2 : 2.6);
    const distance = calm ? 0.29 : 0.14 + (i % 2 ? 0.27 : 0.47) * (1 - (1 - t) ** 3);
    const spread = w * Math.sin(angle) * distance;
    const room = 1 - Math.sign(spread) * center.x - 0.08 * w;
    const x = center.x + spread * THREE.MathUtils.clamp(room / (0.61 * w), 0, 1);
    const y = center.y + h * (0.13 + Math.cos(angle) * distance - 0.14 * t * t);
    if (tag.visible && Math.abs(x) < w * 0.64 && Math.abs(y - h * 0.72) < h * 0.2) continue;
    if (coins.some(({ coin, pos, radius }) => coin.visible &&
      Math.hypot((x - pos.x) / w, (y - pos.y) / h) < radius + 0.08)) continue;
    inView(spark, camera, x, y, 1);
    spark.scale.setScalar(w / camera.projectionMatrix.elements[0] * (i % 2 ? 0.065 : 0.14) * Math.min(1, (1 - t) * 3));
    spark.rotateZ(angle + t * 2);
    spark.updateMatrix();
    burst.setMatrixAt(burst.count++, spark.matrix);
  }
  burst.instanceMatrix.needsUpdate = true;
}

/** Advance animations by dt seconds. calm: the player prefers reduced motion. */
export function updateEffects(dt, calm) {
  if (!calm) drift(dt);
  stars(dt, calm);
  beat += dt;
  // It throbs, and at its widest it is exactly a cuarta.
  target.scale.setScalar(calm ? 1 : 0.89 + 0.11 * Math.sin(beat * 5));
  if (tag.visible) {
    reveal = calm ? 1 : Math.min(1, reveal + dt * 7);
    hand.material.opacity = tail.material.opacity = tag.material.opacity = reveal;
    const p = camera.projectionMatrix.elements;
    inView(tag, camera, 0, 0.72 * Math.min(1, camera.aspect), 1);
    const width = 1.12 / Math.max(p[0], p[5]);
    tag.scale.set(width, width * 112 / 512, 1);
  }

  drawClash(dt, calm);
  drawGrains(grains, dust, dt, calm, 0.04);
}

function drawGrains(list, mesh, dt, calm, size) {
  let active = 0;
  for (const grain of list) {
    grain.life = calm ? 0 : grain.life - dt;
    if (grain.life <= 0) continue;
    grain.velocity.y -= 3.5 * dt;
    grain.position.addScaledVector(grain.velocity, dt);
    const r = grain.life * size;
    mesh.setMatrixAt(active++, matrix.makeScale(r, r, r).setPosition(grain.position));
  }
  mesh.count = active;
  mesh.visible = active > 0;
  if (active) mesh.instanceMatrix.needsUpdate = true;
}
