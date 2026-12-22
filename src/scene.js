// What the player sees: yard, light, coins and aiming marks. No rules and no input here.
import * as THREE from 'three';
import { COIN, CUARTA } from './shot.js';
import { YARD } from './physics.js';

export const scene = new THREE.Scene();
scene.background = new THREE.Color('#9aa1ab');
export const camera = new THREE.PerspectiveCamera(40, 1, 0.02, 30);

function paint(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Pale tile with darker joints, tinted by the material. Two rows when the joints alternate. */
function tiles(bond) {
  const t = paint(256, (g) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#a9a9a9';
    if (bond) {
      g.fillRect(0, 0, 256, 7);
      g.fillRect(0, 128, 256, 7);
      g.fillRect(0, 0, 4, 128);
      g.fillRect(128, 128, 4, 128);
    } else {
      g.fillRect(0, 0, 256, 4);
      g.fillRect(0, 0, 4, 256);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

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

/** Lights and yard. Call once; returns the renderer. */
export function buildScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  scene.add(new THREE.HemisphereLight('#ffffff', '#6b7078', 1.6));
  const sun = new THREE.DirectionalLight('#ffffff', 2.4);
  sun.position.set(1.5, 4, 3);
  sun.target.position.set(0, 0, 0.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.5, far: 9 });
  sun.shadow.normalBias = 0.002;
  scene.add(sun, sun.target);

  // Painted block wall with a darker base, and cement slabs: they show depth and scale.
  const surface = (w, h, color, tileW, tileH, bond) => {
    const map = tiles(bond);
    map.repeat.set(w / tileW, h / tileH);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color, map, roughness: 0.95 }));
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  const ground = surface(40, 10, '#5d554d', 1, 1, false);
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = 5;
  surface(40, 5, '#4f8f94', 0.4, 0.4, true).position.y = 2.5;
  surface(40, 0.8, '#2c5560', 0.4, 0.4, true).position.set(0, 0.4, 0.0005);

  // Yard limits, drawn where the rule applies.
  const { x, z } = YARD;
  const edge = [-x, 0, -x, z, x, z, x, 0].reduce((a, v, i) => (i % 2 ? [...a, 0.002, v] : [...a, v]), []);
  const limits = new THREE.Line(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(edge, 3)),
    new THREE.LineBasicMaterial({ color: '#e8eaee' }),
  );
  scene.add(limits);
  return renderer;
}

// The bar on each face makes the spin readable. Faces are fictional and plain.
function coinMesh(color, bar) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(COIN.radius, COIN.radius, 2 * COIN.half, 48),
    new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.2 }),
  );
  body.castShadow = body.receiveShadow = true;
  const mark = new THREE.Mesh(
    new THREE.BoxGeometry(COIN.radius * 1.3, 2 * COIN.half + 0.0004, COIN.radius * 0.35),
    new THREE.MeshStandardMaterial({ color: bar, roughness: 0.6 }),
  );
  g.add(body, mark);
  scene.add(g);
  return g;
}

const flatRing = (inner, outer, color) => {
  const m = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 64), new THREE.MeshBasicMaterial({ color }));
  scene.add(m);
  return m;
};

export const mine = coinMesh('#ff9f2e', '#3a2200');
export const theirs = coinMesh('#f2f5fa', '#16324f');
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
