// What the player sees: yard, light, coins and aiming marks. No rules and no input here.
import { ranking } from './ranking.js';
import { decorate, paint, relief, remint, yardFloor, yardWall, obstacleMap, roundMap } from './textures.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COIN, CUARTA, MARK } from './shot.js';
import { YARD } from './physics.js';
import { obstacleAt } from './obstacles.js';

export const scene = new THREE.Scene();
scene.background = new THREE.Color('#a3dce7');
export const camera = new THREE.PerspectiveCamera(40, 1, 0.02, 30);

// White with a dark rim: readable over the wall and the floor.
const dotTexture = () =>
  paint(64, (g) => {
    g.beginPath();
    g.arc(32, 32, 26, 0, 7);
    g.fillStyle = '#ffffff';
    g.fill();
    g.lineWidth = 9;
    g.strokeStyle = '#071f39';
    g.stroke();
  });

const designs = new Map();
const murals = new Map();
const square = new THREE.PlaneGeometry(1, 1);
let signed; // the nickname as last painted
export function setGraffiti(placements, editing) {
  const name = ranking.name();
  const tag = designs.get('apodo');
  if (tag && name && name !== signed) {
    const g = tag.image.getContext('2d');
    g.clearRect(0, 0, 256, 256);
    decorate(g, 'apodo');
    tag.needsUpdate = true;
  }
  if (name) signed = name;
  for (const mesh of murals.values()) mesh.visible = false;
  for (const [id, { x, y, size, turn = 0 }] of Object.entries(placements || {})) {
    const [design] = id.split(':');
    if (design === 'apodo' && !name) continue;
    if (!murals.has(id)) {
      if (!designs.has(design)) designs.set(design, paint(256, g => decorate(g, design)));
      const map = designs.get(design);
      const mesh = new THREE.Mesh(square,
        new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
      scene.add(mesh);
      murals.set(id, mesh);
    }
    const mesh = murals.get(id);
    mesh.visible = true;
    mesh.position.set(x, y, 0.001);
    mesh.scale.setScalar(size);
    mesh.rotation.z = -turn * Math.PI / 180;
    mesh.material.opacity = editing === id ? 1 : 0.52;
    mesh.renderOrder = editing === id ? -1 : -2;
  }
}

// Only the wall, lines and stencils belong in the editor, including in the shadow pass.
export function renderWall(renderer, lens) {
  const keep = new Set([...yards.values(), ...murals.values(), sky, sun, sun.target, limits]);
  const hidden = scene.children.filter(child => child.visible && !keep.has(child));
  for (const child of hidden) child.visible = false;
  renderer.render(scene, lens);
  for (const child of hidden) child.visible = true;
}

const sky = new THREE.HemisphereLight('#fffafa', '#b1a1aa', 1.75);
const sun = new THREE.DirectionalLight('#ffe1ae', 2.3);
const lighting = {
  barrio: [3.6, 4],
  escuela: [-3, 5],
  pulperia: [-2, 4],
  estacion: [3, 3],
  playa: [2.6, 4.6],
  iglesia: [-2.8, 5.4],
};
const yards = new Map();
let blocks;
const pieces = [];

export function rollObstacles(time) {
  for (const { o, mesh } of pieces) {
    if (!o.move) continue;
    const { x } = obstacleAt(o, time);
    mesh.position.x = x;
    if (o.shape === 'ball') mesh.rotation.z = -(x - o.x) / (o.w / 2);
  }
}

function setPieces(obstacles) {
  for (const { mesh } of pieces) {
    scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.map.dispose();
    mesh.material.dispose();
  }
  pieces.length = 0;
  for (const o of obstacles) {
    if (!o.shape && !o.move) continue;
    const r = o.w / 2;
    const geometry = !o.shape ? new THREE.BoxGeometry(o.w, o.h, o.d)
      : o.shape === 'ball' ? new THREE.SphereGeometry(r, 32, 24)
      : new THREE.CylinderGeometry(o.shape === 'cone' ? 0 : r, r, o.h, 40);
    // Keep the side painting off the flat caps.
    if (o.shape === 'pot') {
      const uv = geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        const top = geometry.attributes.normal.getY(i) > 0;
        uv.setY(i, (top ? .5 : 0) + uv.getY(i) * .5);
      }
    } else if (o.shape) for (const group of geometry.groups.slice(1)) {
      for (let i = group.start; i < group.start + group.count; i++) {
        geometry.attributes.uv.setXY(geometry.index.getX(i), 0.5, 0.8);
      }
    }
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: roundMap(o.shape) }));
    mesh.position.set(o.x, o.h / 2, o.z);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    pieces.push({ o, mesh });
  }
}

export function setYard(id, obstacles = []) {
  if (!yards.has(id)) yards.set(id, buildYard(id));
  for (const [key, group] of yards) group.visible = key === id;
  const [sx, sy] = lighting[id];
  scene.background.set('#59b7e2');
  sky.color.set('#fffdf3');
  sky.intensity = 2.7;
  sun.color.set('#fff6df');
  sun.intensity = 1.8;
  sun.position.set(sx, sy, 3.5);

  if (blocks) {
    scene.remove(blocks);
    blocks.geometry.dispose();
  }
  setPieces(obstacles);
  const staticBoxes = obstacles.filter(o => !o.shape && !o.move);
  if (!staticBoxes.length) return;
  // One atlas and one draw for all solid boxes, including in the shadow pass.
  const boxes = staticBoxes.map(({ kind, x, z, w, h, d }) => {
    const box = new THREE.BoxGeometry(w, h, d);
    const tile = ['ladrillo', 'cajon', 'banco'].indexOf(kind);
    const uv = box.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, (tile + 0.02 + uv.getX(i) * 0.96) / 3);
    return box.translate(x, h / 2, z);
  });
  const material = blocks?.material ?? new THREE.MeshStandardMaterial({ map: obstacleMap() });
  blocks = new THREE.Mesh(mergeGeometries(boxes), material);
  for (const box of boxes) box.dispose();
  blocks.castShadow = blocks.receiveShadow = true;
  scene.add(blocks);
}

/** Lights and yard. Call once; returns the renderer. */
export function buildScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  scene.add(sky);
  setYard('barrio');
  sun.target.position.set(0, 0, 0.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.5, far: 9 });
  sun.shadow.normalBias = 0.00015;
  sun.shadow.radius = 2;
  scene.add(sun, sun.target);

  addLimits();
  return renderer;
}

function buildYard(id) {
  const group = new THREE.Group();
  scene.add(group);
  const surface = (w, h, map) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.82 }));
    m.receiveShadow = true;
    group.add(m);
    return m;
  };
  const ground = surface(40, 10, yardFloor(id));
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = 5;
  surface(40, 4, yardWall(id)).position.y = 2;
  return group;
}

// A single cutout shared by all locations, always above the playable wall.
const cloudMap = paint(512, g => {
  g.canvas.height = 64;
  g.fillStyle = '#fffdf3';
  for (const x of [95, 380]) {
    for (const [offset, r] of [[-43, 17], [-14, 32], [16, 25], [42, 14]]) {
      g.beginPath();
      g.arc(x + offset, 51, r, Math.PI, 2 * Math.PI);
      g.fill();
    }
  }
});
const clouds = new THREE.Mesh(new THREE.PlaneGeometry(6, .75),
  new THREE.MeshBasicMaterial({ map: cloudMap, transparent: true, depthWrite: false }));
clouds.position.set(0, 3.84, .002);
scene.add(clouds);
let breeze = 0;
export function drift(dt) {
  breeze += dt * .15;
  clouds.position.x = .32 * Math.sin(breeze);
}

let limits;
function addLimits() {
  const { x, z } = YARD;
  // They go up the wall too: the point to hit stays between them.
  const top = MARK.maxY;
  const edge = [-x, top, 0.004, -x, 0.002, 0.004, -x, 0.002, z, x, 0.002, z, x, 0.002, 0.004, x, top, 0.004];
  limits = new THREE.Line(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(edge, 3)),
    new THREE.LineBasicMaterial({ color: '#e8eaee' }),
  );
  scene.add(limits);
}
/** Where the throw may aim: only useful while playing. */
export function showLimits(on) {
  limits.visible = on;
}

export { coinImage } from './textures.js';


export function setCoin(player, id) {
  const coin = player === 1 ? mine : theirs;
  remint(coin.userData.face, id);
}
const reeds = paint(512, (g) => {
  g.canvas.height = 8;
  g.fillStyle = '#eeeeee';
  g.fillRect(0, 0, 512, 8);
  g.fillStyle = '#686868';
  for (let i = 0; i < 512; i += 4) g.fillRect(i, 0, 1, 8);
});

function coinMesh(silver) {
  const group = new THREE.Group();
  const { radius: r, half: h } = COIN;
  const bevel = h * 0.32;
  const profile = [
    new THREE.Vector2(r - bevel, -h), new THREE.Vector2(r, bevel - h),
    new THREE.Vector2(r, h - bevel), new THREE.Vector2(r - bevel, h),
  ];
  const metal = (geometry, map) => {
    const color = map === reeds ? (silver ? '#bed9ec' : '#ed853a') : '#ffffff';
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, map }));
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };
  metal(new THREE.LatheGeometry(profile, 64), reeds);
  const reverse = relief(false, silver);
  group.userData.face = relief(true, silver);
  for (const [index, map] of [group.userData.face, reverse].entries()) {
    const sign = index ? -1 : 1;
    const face = metal(new THREE.CircleGeometry(r - bevel, 64), map);
    face.rotation.x = -sign * Math.PI / 2;
    face.position.y = sign * h;
  }
  scene.add(group);
  return group;
}

const flatRing = (inner, outer, color) => {
  const m = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 64), new THREE.MeshBasicMaterial({ color }));
  scene.add(m);
  return m;
};

export const mine = coinMesh(false);
export const theirs = coinMesh(true);
// Touching this ring with the edge of your coin means a gap of 20 cm.
export const cuartaRing = flatRing(CUARTA + COIN.radius - 0.007, CUARTA + COIN.radius, '#ffffff');
cuartaRing.rotation.x = -Math.PI / 2;
export const markRing = flatRing(0.025, 0.057, '#071f39');
markRing.add(new THREE.Mesh(new THREE.RingGeometry(0.034, 0.048, 64), new THREE.MeshBasicMaterial({ color: '#ffffff' })));
markRing.children[0].position.z = 0.0005;
export const arc = new THREE.Points(
  new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(48 * 3), 3))
    .setAttribute('color', new THREE.BufferAttribute(new Float32Array(48 * 4).fill(1), 4)),
  new THREE.PointsMaterial({ map: dotTexture(), size: 7, sizeAttenuation: false, transparent: true, depthTest: false, vertexColors: true }),
);
arc.frustumCulled = false;
scene.add(arc);
