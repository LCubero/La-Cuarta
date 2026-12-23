// Things that only help to read the throw. They never touch the physics.
import * as THREE from 'three';

import { camera, scene } from './scene.js';
import { COIN, CUARTA } from './shot.js';
import { paint } from './textures.js';

function chalk(size, draw) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({
    map: paint(512, draw), transparent: true, depthWrite: false,
  }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.0004;
  return mesh;
}

/** Chalk footprints where the player stands. The caller sets position.x and position.z. */
export const feet = new THREE.Group();
feet.add(chalk(0.512, (g) => {
  for (const side of [-1, 1]) {
    g.save();
    g.translate(256 + side * 123, 256);
    g.scale(side, 1);
    g.rotate(0.13);
    g.strokeStyle = '#fff1d6e6';
    g.fillStyle = '#ffeac65c';
    g.lineWidth = 7;
    const sole = new Path2D('M-39 42 C-24 -3 -70 -32 -49 -102 C-34 -158 37 -139 50 -65 Q59 -20 34 42 Z M-39 61 H34 Q48 135 -3 135 Q-51 135 -39 61 Z');
    g.fill(sole);
    g.stroke(sole);
    g.strokeStyle = '#fff1d68c';
    for (let y = -85; y <= 95; y += 30) {
      if (y === 35 || y === 65) continue;
      g.stroke(new Path2D('M-26 ' + y + ' l24 12 24 -12'));
    }
    g.restore();
  }
}));
scene.add(feet);

/** A small arrow over the coin to reach, which is only a few pixels wide from afar. The caller sets position. */
export const pointer = new THREE.Group();
const arrow = new THREE.Sprite(new THREE.SpriteMaterial({
  map: paint(64, (g) => {
    const shape = new Path2D('M10 12 H54 L32 52 Z');
    g.lineJoin = 'round';
    g.lineWidth = 14;
    g.strokeStyle = '#14181d';
    g.stroke(shape);
    g.fillStyle = '#ffd54a';
    g.fill(shape);
  }),
  sizeAttenuation: false, depthTest: false, depthWrite: false,
}));
arrow.center.set(0.5, 0);
arrow.scale.setScalar(0.03);
arrow.renderOrder = 4;
pointer.add(arrow);
scene.add(pointer);
let beat = 0;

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
  new THREE.MeshBasicMaterial({ color: '#ffe1ad', transparent: true, opacity: 0.68, depthWrite: false }), count);
dust.frustumCulled = false;
dust.visible = false;
scene.add(dust);
const grains = Array.from({ length: count }, () => ({
  position: new THREE.Vector3(), velocity: new THREE.Vector3(), life: 0,
}));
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

const ruler = new THREE.Group();
// The two tips are at (56,256) and (456,256), 400 texels apart.
const hand = chalk(CUARTA * 512 / 400, (g) => {
  const outline = new Path2D('M56 256 Q56 230 91 243 L168 270 Q187 276 179 249 L121 111 C112 81 145 74 157 99 L218 213 Q227 227 228 205 L218 53 C216 21 256 20 258 52 L273 202 Q277 219 284 202 L326 85 C336 58 369 71 362 99 L330 246 Q327 264 345 258 L430 239 Q456 232 456 256 Q456 269 439 277 L364 327 Q317 360 312 416 Q251 436 190 416 Q184 373 124 332 L69 281 Q56 270 56 256 Z');
  g.fillStyle = '#fff5d42b';
  g.fill(outline);
  g.lineJoin = 'round';
  g.strokeStyle = '#fff5d4';
  g.lineWidth = 6;
  g.stroke(outline);
  g.lineWidth = 3;
  g.setLineDash([10, 9]);
  g.stroke(new Path2D('M56 256 H456'));
});
const tail = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.0025),
  new THREE.MeshBasicMaterial({ color: '#fff5d4', transparent: true, depthWrite: false }));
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
  g.fillStyle = win ? '#104942' : '#542717';
  g.beginPath();
  g.roundRect(0, 0, 512, 112, 56);
  g.fill();
  g.fillStyle = '#fff8df';
  g.font = 'bold 50px sans-serif';
  g.textAlign = 'center';
  g.fillText(touched ? '¡Se tocaron!' : (win ? '¡Cuarta! ' : 'Lejos · ') + (gap * 100).toFixed(1).replace('.', ',') + ' cm', 256, 73, 458);
  map.needsUpdate = true;
}

/** Advance animations by dt seconds. calm: the player prefers reduced motion. */
export function updateEffects(dt, calm) {
  beat += dt;
  arrow.position.y = 0.03 + (calm ? 0 : 0.012 * Math.abs(Math.sin(beat * 3)));
  if (tag.visible) {
    reveal = calm ? 1 : Math.min(1, reveal + dt * 7);
    hand.material.opacity = tail.material.opacity = tag.material.opacity = reveal;
    const p = camera.projectionMatrix.elements;
    inView(tag, camera, 0, 0.72 * Math.min(1, camera.aspect), 1);
    const width = 1.12 / Math.max(p[0], p[5]);
    tag.scale.set(width, width * 112 / 512, 1);
  }

  let active = 0;
  for (const grain of grains) {
    grain.life = calm ? 0 : grain.life - dt;
    if (grain.life <= 0) continue;
    grain.velocity.y -= 3.5 * dt;
    grain.position.addScaledVector(grain.velocity, dt);
    const r = grain.life * 0.04;
    dust.setMatrixAt(active++, matrix.makeScale(r, r, r).setPosition(grain.position));
  }
  dust.count = active;
  dust.visible = active > 0;
  if (active) dust.instanceMatrix.needsUpdate = true;
}
