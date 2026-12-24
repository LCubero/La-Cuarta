// What the player sees: yard, light, coins and aiming marks. No rules and no input here.
import { decorate, paint, cement, plaster, relief, remint, yardFloor, yardWall, landmark, obstacleMap, roundMap } from './textures.js';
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
    g.arc(32, 32, 24, 0, 7);
    g.fillStyle = '#ffffff';
    g.fill();
    g.lineWidth = 12;
    g.strokeStyle = '#14181d';
    g.stroke();
  });

const murals = new Map();
const square = new THREE.PlaneGeometry(1, 1);
export function setGraffiti(placements, editing) {
  for (const mesh of murals.values()) mesh.visible = false;
  for (const [id, { x, y, size }] of Object.entries(placements || {})) {
    if (!murals.has(id)) {
      const map = paint(256, g => decorate(g, id));
      const mesh = new THREE.Mesh(square,
        new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
      scene.add(mesh);
      murals.set(id, mesh);
    }
    const mesh = murals.get(id);
    mesh.visible = true;
    mesh.position.set(x, y, 0.004);
    mesh.scale.setScalar(size);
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
  barrio: ['#a3dce7', '#fffafa', 1.75, '#ffe1ae', 2.3, 3.6, 4],
  escuela: ['#a4dcff', '#e1f4ff', 1.8, '#fff3d9', 2.1, -3, 5],
  pulperia: ['#57486c', '#cfbcff', 1.3, '#ffbf74', 2.8, -2, 4],
  estacion: ['#c3d2da', '#d9eaff', 2.2, '#fffbeb', 1.45, 3, 3],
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
    if (o.shape) for (const group of geometry.groups.slice(1)) {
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
  const [background, ambient, fill, direct, intensity, sx, sy] = lighting[id];
  scene.background.set(background);
  sky.color.set(ambient);
  sky.intensity = fill;
  sun.color.set(direct);
  sun.intensity = intensity;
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
  const ground = surface(40, 10, id === 'barrio' ? cement() : yardFloor(id));
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = 5;
  surface(40, 4, id === 'barrio' ? plaster() : yardWall(id)).position.y = 2;
  if (id !== 'barrio') {
    const map = landmark(id);
    for (const x of [-3.2, 3.2]) surface(1.9, 0.95, map).position.set(x, 1.68, 0.004);
    return group;
  }

  // Wooden casements with painted iron grilles, beyond the sidelines.
  const windowMap = paint(512, (g) => {
    g.fillStyle = '#573120';
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = '#a66338';
    g.fillRect(7, 7, 498, 495);
    g.fillStyle = '#233c40';
    g.fillRect(29, 29, 454, 454);
    g.fillStyle = '#497476';
    for (const x of [36, 272]) {
      g.fillRect(x, 36, 204, 114);
      g.fillRect(x, 178, 204, 296);
    }
    g.fillStyle = '#814726';
    g.fillRect(243, 28, 26, 456);
    g.fillRect(26, 153, 460, 22);
    g.strokeStyle = '#1b2c32';
    g.lineWidth = 8;
    for (let x = 46; x < 500; x += 70) {
      g.beginPath();
      g.moveTo(x, 15);
      g.lineTo(x, 496);
      g.stroke();
      g.beginPath();
      g.arc(x, 324, 34, 0, 7);
      g.stroke();
    }
  });
  for (const x of [-2.99, 2.99]) surface(1.5, 1.2, windowMap).position.set(x, 1.46, 0.004);

  return group;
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

export { coinImage } from './textures.js';
const reverse = relief(false);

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

function coinMesh(color, emissive) {
  const group = new THREE.Group();
  const { radius: r, half: h } = COIN;
  const bevel = h * 0.32;
  const profile = [
    new THREE.Vector2(r - bevel, -h), new THREE.Vector2(r, bevel - h),
    new THREE.Vector2(r, h - bevel), new THREE.Vector2(r - bevel, h),
  ];
  const metal = (geometry, map) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      color, emissive, map, emissiveMap: map, bumpMap: map, bumpScale: 0.00025,
      roughness: 0.34, metalness: 0.28,
    }));
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };
  const rim = metal(new THREE.LatheGeometry(profile, 64), reeds);
  rim.material.emissiveIntensity = 0.45;
  group.userData.face = relief(true);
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

export const mine = coinMesh('#ffac54', '#ff9433');
export const theirs = coinMesh('#f2f5fa', '#a7bdd8');
// Touching this ring with the edge of your coin means a gap of 20 cm.
export const cuartaRing = flatRing(CUARTA + COIN.radius - 0.007, CUARTA + COIN.radius, '#ffffff');
cuartaRing.rotation.x = -Math.PI / 2;
export const markRing = flatRing(0.022, 0.05, '#14181d');
markRing.add(new THREE.Mesh(new THREE.RingGeometry(0.028, 0.044, 64), new THREE.MeshBasicMaterial({ color: '#ffffff' })));
markRing.children[0].position.z = 0.001;
export const arc = new THREE.Points(
  new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(28 * 3), 3)),
  new THREE.PointsMaterial({ map: dotTexture(), size: 9, sizeAttenuation: false, transparent: true, depthTest: false }),
);
arc.frustumCulled = false;
scene.add(arc);
