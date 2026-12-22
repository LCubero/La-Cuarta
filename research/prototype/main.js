// Gray prototype: judge the physics and compare two throwing controls. Not the final game.
import * as THREE from 'three';
import { COIN, CUARTA, FROM, MARK, SIDE, TILT, aimedVelocity, arcPoint, bonuses, clamp, focusOpen, judge, launch, panBy, points, pullPower, sideAt, swipeThrow, zoomAt } from './shot.js';
import { YARD, createTable, initPhysics, rivalShot } from './physics.js';

const $ = (id) => document.getElementById(id);
const canvas = $('view');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const cm = (m) => (m * 100).toLocaleString('es-CR', { maximumFractionDigits: 1 });

const TURN = 'Tu turno: acércate a la moneda blanca.';
const RESULTS = {
  touch: () => '¡La tocaste!',
  cuarta: (s) => `¡A una cuarta! Quedó a ${cm(s.gap)} cm.`,
  miss: (s) => `Quedó a ${cm(s.gap)} cm. La cuarta son 20 cm.`,
  left: () => 'Se salió del patio.',
  repeat: () => 'No pegó primero en la pared. Se repite.',
  timeout: () => 'La moneda no paró. Se repite.',
};

// --- Scene -----------------------------------------------------------------
const scene = new THREE.Scene();
scene.background = new THREE.Color('#9aa1ab');
const camera = new THREE.PerspectiveCamera(40, 1, 0.02, 30);
const look = new THREE.Vector3();
const eyeGoal = new THREE.Vector3();
const lookGoal = new THREE.Vector3();
let renderer;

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

function buildScene() {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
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

const mine = coinMesh('#ff9f2e', '#3a2200');
const theirs = coinMesh('#f2f5fa', '#16324f');
// Touching this ring with the edge of your coin means a gap of 20 cm.
const cuartaRing = flatRing(CUARTA + COIN.radius - 0.007, CUARTA + COIN.radius, '#ffffff');
cuartaRing.rotation.x = -Math.PI / 2;
const markRing = flatRing(0.022, 0.05, '#14181d');
markRing.add(new THREE.Mesh(new THREE.RingGeometry(0.028, 0.044, 64), new THREE.MeshBasicMaterial({ color: '#ffffff' })));
markRing.children[0].position.z = 0.001;
const arc = new THREE.Points(
  new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(28 * 3), 3)),
  new THREE.PointsMaterial({ map: dotTexture(), size: 9, sizeAttenuation: false, transparent: true, depthTest: false }),
);
arc.frustumCulled = false;
scene.add(arc);

// --- State -----------------------------------------------------------------
const state = { phase: 'loading', mode: 'aim', power: 0, charging: false, speed: 0, score: 0, won: false, bonus: [], focus: null };
const mark = { x: 0, y: 0.6 };
const setup = { from: { ...FROM }, tilt: TILT };
let rivalStart;
let table;
let drag = null;

const velocity = (power = state.power) => aimedVelocity(mark, power, setup.from);
// Shots that earn a bonus are the hard ones: only those need concentration.
const isHard = () => bonuses(setup.from, rivalStart.p).length > 0;
const tuning = () => !$('tune').hidden;
const say = (text) => {
  if ($('status').textContent !== text) $('status').textContent = text;
};

function reset(newRival) {
  if (newRival) {
    rivalStart = rivalShot(Math.random);
    state.won = false;
  }
  table?.free();
  table = createTable(rivalStart);
  Object.assign(state, { phase: 'aim', power: 0, charging: false, focus: null });
  drag = null;
  say(TURN);
  for (const m of ['aim', 'flick']) $(`hint-${m}`).classList.toggle('off', m !== state.mode);
  canvas.setAttribute('aria-describedby', `hint-${state.mode} keys`);
  $('again').disabled = true;
  $('next').disabled = false;
  endCloseUp();
  frameCamera(true);
}

function throwCoin(vel) {
  state.speed = Math.hypot(vel.x, vel.y, vel.z);
  state.charging = false;
  state.phase = 'fly';
  state.paid = false;
  drag = null;
  endCloseUp();
  state.bonus = bonuses(setup.from, rivalStart.p);
  // Easy shots and control B have no ring: the coin always leaves the hand flat.
  const { steady, tilt, spin } = launch(state.focus === null ? 0 : focusOpen(state.focus), Math.random, setup.tilt);
  const ringed = state.focus !== null;
  state.focus = null;
  table.throwCoin(vel, { ...setup.from }, tilt, spin);
  say(!ringed ? 'En el aire…' : steady ? 'En el aire: ¡pulso firme!' : 'En el aire: tembló la mano.');
  $('again').disabled = false;
}

function updateResult() {
  const s = table.shot;
  if (s.invalid) say(RESULTS.repeat());
  else if (s.touch) win('touch');
  if (!s.done) return;
  state.phase = 'done';
  const kind = judge(s);
  if (kind === 'cuarta') win(kind);
  else if (kind !== 'touch') say(RESULTS[kind](s));
}

// Each coin is won once: repeating the same winning throw is practice, not points.
function win(kind) {
  if (state.paid) return;
  state.paid = true;
  const text = RESULTS[kind](table.shot);
  if (state.won) return say(`${text} Ya habías ganado esta moneda.`);
  state.won = true;
  const n = points(kind, state.bonus);
  state.score += n;
  say(`${text} +${n}${state.bonus.length ? `: ${state.bonus.join(', ')}` : ''}.`);
}

// --- Camera ----------------------------------------------------------------
const PITCH = 0.55;
const back = new THREE.Vector3();
const right = new THREE.Vector3();
const up = new THREE.Vector3();
const point = new THREE.Vector3();
// Corners that must stay visible while aiming, before any zoom.
const AREA = [-1, 1].flatMap((s) => [
  new THREE.Vector3(s * 0.65, 1.5, 0),
  new THREE.Vector3(s * 0.7, 0, 0),
  new THREE.Vector3(s * 0.7, 0, 1.5),
]);

function frameCamera(jump) {
  const flying = state.phase === 'fly' || state.phase === 'done';
  const close = flying && table.shot.wall && (!calm.matches || state.phase === 'done');
  const tan = (deg) => Math.tan((deg * Math.PI) / 360);
  if (close) {
    // Move closer instead of enlarging the coin: frame both coins.
    const a = table.coin.now.p;
    const b = table.rival.now.p;
    const span = Math.hypot(a.x - b.x, a.z - b.z) + 0.3 + a.y;
    const d = span / (2 * tan(40) * Math.min(1, camera.aspect));
    lookGoal.set((a.x + b.x) / 2, a.y / 2, (a.z + b.z) / 2);
    eyeGoal.set(lookGoal.x, lookGoal.y + d * 0.8, lookGoal.z + d * 0.6);
  } else {
    // Back away until the whole target area fits, whatever the screen shape.
    // The view turns part of the way with the thrower, more on narrow screens, to keep the throw in sight.
    lookGoal.set(0, 0.45, 0.35);
    const ty = tan(40) * 0.96;
    const tx = ty * camera.aspect;
    const yaw = Math.atan2(setup.from.x, setup.from.z) * clamp(1.1 - camera.aspect * 0.4, 0.2, 0.8);
    back.set(Math.sin(yaw) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(yaw) * Math.cos(PITCH));
    right.set(Math.cos(yaw), 0, -Math.sin(yaw));
    up.crossVectors(back, right);
    let d = 1;
    const fits = (corner) => {
      const v = point.copy(corner).sub(lookGoal);
      const depth = d - v.dot(back);
      return Math.abs(v.dot(right)) < depth * tx && Math.abs(v.dot(up)) < depth * ty;
    };
    while (d < 12 && !AREA.every(fits)) d += 0.02;
    eyeGoal.copy(lookGoal).addScaledVector(back, d);
  }
  if (jump || calm.matches) {
    camera.position.copy(eyeGoal);
    look.copy(lookGoal);
  }
}

// --- Zoom ------------------------------------------------------------------
let view = { zoom: 1, x: 0, y: 0, pan: 0 };
function applyView() {
  const { clientWidth: w, clientHeight: h } = canvas;
  camera.setViewOffset(w, h, (view.x + view.pan) * w, view.y * h, w / view.zoom, h / view.zoom);
}
function zoom(factor, ax, ay) {
  view = zoomAt(view, factor, ax, ay);
  applyView();
}
// Buttons and keys zoom towards the coin to reach, or the middle once it has been thrown.
function zoomStep(factor) {
  if (state.phase !== 'aim') return zoom(factor, 0.5, 0.5);
  point.copy(theirs.position).project(camera);
  zoom(factor, clamp((point.x + 1) / 2, 0, 1), clamp((1 - point.y) / 2, 0, 1));
}
function pan(dx) {
  view = panBy(view, dx);
  applyView();
}
// A close or moved view would lose the flying coin. A wide view is kept.
function endCloseUp() {
  if (view.zoom <= 1) return pan(-view.pan);
  view = { zoom: 1, x: 0, y: 0, pan: 0 };
  applyView();
}

function resize() {
  const { clientWidth: w, clientHeight: h } = canvas;
  if (!w || !h) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  arc.material.size = 9 * renderer.getPixelRatio();
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  applyView();
  frameCamera(true);
}

// --- Input -----------------------------------------------------------------
const ray = new THREE.Raycaster();
const wallPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

function wallPoint(e) {
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera({ x: ((e.clientX - r.left) / r.width) * 2 - 1, y: 1 - ((e.clientY - r.top) / r.height) * 2 }, camera);
  return ray.ray.intersectPlane(wallPlane, point);
}

// Throw from where the finger is.
function moveHand(e) {
  const r = canvas.getBoundingClientRect();
  setup.from.x = sideAt((e.clientX - r.left) / r.width);
}

function moveMark(x, y) {
  mark.x = clamp(x, -MARK.x, MARK.x);
  mark.y = clamp(y, MARK.minY, MARK.maxY);
}

// Two fingers zoom and move the view; they never throw.
const fingers = new Map();
let pinch = null;
let grab = null; // right mouse button: move the view
function readPinch() {
  const r = canvas.getBoundingClientRect();
  const [a, b] = [...fingers.values()];
  return {
    gap: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)),
    x: ((a.x + b.x) / 2 - r.left) / r.width,
    y: ((a.y + b.y) / 2 - r.top) / r.height,
  };
}
const lift = (e) => {
  fingers.delete(e.pointerId);
  if (e.pointerId === grab?.id) grab = null;
  if (!fingers.size) pinch = null;
};

canvas.addEventListener('pointerdown', (e) => {
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size === 2) {
    canvas.setPointerCapture(e.pointerId);
    if (drag) {
      cancel();
      say(TURN);
    }
    pinch = readPinch();
  }
  if (pinch) return;
  if (e.button === 2 && !drag) {
    canvas.setPointerCapture(e.pointerId);
    grab = { id: e.pointerId, x: e.clientX };
    return;
  }
  if (state.phase !== 'aim' || drag || state.charging || e.button) return;
  canvas.setPointerCapture(e.pointerId);
  const hit = wallPoint(e);
  const kind = state.mode === 'flick' ? 'swipe' : hit && hit.y > 0 ? 'mark' : 'pull';
  drag = { id: e.pointerId, kind, y: e.clientY, trail: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }] };
  if (kind === 'mark') moveMark(hit.x, hit.y);
  else moveHand(e);
});

canvas.addEventListener('pointermove', (e) => {
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch) {
    if (fingers.size !== 2) return;
    const next = readPinch();
    view = { ...view, y: view.y - (next.y - pinch.y) / view.zoom };
    pan((pinch.x - next.x) / view.zoom);
    zoom(next.gap / pinch.gap, next.x, next.y);
    pinch = next;
    return;
  }
  if (e.pointerId === grab?.id) {
    pan((grab.x - e.clientX) / canvas.clientWidth / view.zoom);
    grab.x = e.clientX;
    return;
  }
  if (e.pointerId !== drag?.id) return;
  if (drag.kind === 'mark') {
    const hit = wallPoint(e);
    if (hit) moveMark(hit.x, hit.y);
  } else if (drag.kind === 'pull') {
    moveHand(e);
    state.power = pullPower((e.clientY - drag.y) / canvas.clientHeight);
    drag.x = e.clientX;
    drag.now = e.clientY;
    // The ring starts once there is strength to throw with, and only for a hard shot.
    if (!state.power || !isHard()) state.focus = null;
    else state.focus ??= 0;
    const ready = state.focus === null ? 'Suelta para tirar.' : 'Tiro difícil: suelta con el aro cerrado.';
    say(state.power ? `${ready} Sube para cancelar.` : 'Jala más hacia abajo para tirar.');
  } else {
    // One gesture: it starts where you throw from and ends where the coin goes.
    const hit = wallPoint(e);
    if (hit) moveMark(hit.x, hit.y);
    drag.trail.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
  }
});

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (drag) return;
  const r = canvas.getBoundingClientRect();
  const unit = e.deltaMode ? 33 : 1;
  // Shift and wheel, or a sideways trackpad move, shifts the view.
  const sideways = e.shiftKey ? e.deltaX || e.deltaY : e.deltaX;
  if (Math.abs(sideways) > Math.abs(e.shiftKey ? 0 : e.deltaY)) return pan((sideways * unit) / r.width / view.zoom);
  const pixels = e.deltaY * unit;
  zoom(Math.exp(-clamp(pixels, -200, 200) * 0.002), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
}, { passive: false });
$('left').addEventListener('click', () => pan(-0.2 / view.zoom));
$('right').addEventListener('click', () => pan(0.2 / view.zoom));
$('in').addEventListener('click', () => zoomStep(1.4));
$('out').addEventListener('click', () => zoomStep(1 / 1.4));

canvas.addEventListener('pointerup', (e) => {
  lift(e);
  if (e.pointerId !== drag?.id) return;
  const { kind, trail } = drag;
  drag = null;
  if (kind === 'pull') {
    if (state.power) throwCoin(velocity());
    else say('Tiro cancelado. Jala hacia abajo para tirar.');
  } else if (kind === 'swipe') {
    const end = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    const thrown = swipeThrow([...trail, end], canvas.clientHeight, () => wallPoint(e));
    if (!thrown) return say('Muy suave. Desliza más rápido hacia arriba.');
    if (thrown.mark) moveMark(thrown.mark.x, thrown.mark.y);
    state.power = thrown.power;
    throwCoin(velocity());
  }
});

function cancel() {
  if (state.phase !== 'aim') return;
  drag = null;
  Object.assign(state, { power: 0, charging: false, focus: null });
  say('Tiro cancelado.');
}
canvas.addEventListener('pointercancel', (e) => {
  lift(e);
  if (drag) cancel();
});
canvas.addEventListener('blur', () => (state.charging || (state.focus !== null && !drag)) && cancel());
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener('keydown', (e) => {
  if (!e.ctrlKey && !e.metaKey && (e.key === '+' || e.key === '-')) return zoomStep(e.key === '+' ? 1.4 : 1 / 1.4);
  const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (!step && e.key !== ' ' && e.key !== 'Escape') return;
  e.preventDefault();
  if (state.phase !== 'aim' || drag) return;
  if (e.key === 'Escape') cancel();
  else if (e.key === ' ') {
    if (e.repeat) return;
    if (state.focus !== null) return throwCoin(velocity());
    state.power = 0;
    state.charging = true;
    say('Suelta espacio para tirar. Escape cancela.');
  } else if (e.shiftKey) {
    setup.from.x = clamp(setup.from.x + step[0] * 0.05, -SIDE, SIDE);
    // Back in an easy place there is nothing to concentrate on: charge again.
    if (state.focus !== null && !isHard()) {
      Object.assign(state, { power: 0, focus: null });
      say('Tiro sencillo: mantén espacio para cargar.');
    }
  } else moveMark(mark.x + step[0] * 0.03, mark.y + step[1] * 0.03);
});
canvas.addEventListener('keyup', (e) => {
  if (e.key !== ' ' || !state.charging) return;
  if (state.mode === 'flick' || !isHard()) return throwCoin(velocity());
  // A hard shot with the keyboard: strength first, then concentration.
  state.charging = false;
  state.focus = 0;
  say('Presiona espacio con el aro cerrado. Escape cancela.');
});

$('again').addEventListener('click', () => { reset(false); canvas.focus({ preventScroll: true }); });
$('next').addEventListener('click', () => { reset(true); canvas.focus({ preventScroll: true }); });
for (const input of document.getElementsByName('mode')) {
  input.addEventListener('change', () => {
    state.mode = input.value;
    if (state.phase !== 'loading') reset(false);
  });
}

// --- Tuning ----------------------------------------------------------------
const num = (v, digits) => v.toLocaleString('es-CR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const SLIDERS = {
  dist: (v) => { setup.from.z = v; return `${num(v, 1)} m`; },
  hand: (v) => { setup.from.y = v; return `${num(v, 2)} m`; },
  tilt: (v) => { setup.tilt = (v * Math.PI) / 180; return `${v}°`; },
};
function readSliders() {
  for (const [id, apply] of Object.entries(SLIDERS)) $(`out-${id}`).textContent = apply($(id).valueAsNumber);
}
for (const id of Object.keys(SLIDERS)) {
  $(id).addEventListener('input', () => {
    readSliders();
    // Moving a slider after a throw goes back to aiming at the same coin.
    if (state.phase === 'done') reset(false);
  });
}
$('defaults').addEventListener('click', () => {
  for (const id of Object.keys(SLIDERS)) $(id).value = $(id).defaultValue;
  readSliders();
  if (state.phase === 'done') reset(false);
});
$('adjust').addEventListener('click', () => {
  const open = $('tune').hidden;
  $('tune').hidden = !open;
  $('adjust').setAttribute('aria-expanded', String(open));
  $('adjust').textContent = open ? 'Cerrar' : 'Ajustar';
});
readSliders();

// --- Loop ------------------------------------------------------------------
const qa = new THREE.Quaternion();
const qb = new THREE.Quaternion();
function place(mesh, c, k) {
  mesh.position.lerpVectors(c.prev.p, c.now.p, k);
  mesh.quaternion.slerpQuaternions(qa.copy(c.prev.q), qb.copy(c.now.q), k);
}

// The moving ring meets the fixed one when it is time to release.
const RING = { closed: 34, open: 64 };
function drawFocus() {
  const on = state.focus !== null;
  $('focus').hidden = !on;
  if (!on) return;
  const open = focusOpen(state.focus);
  const { clientWidth: w, clientHeight: h } = canvas;
  const r = canvas.getBoundingClientRect();
  const edge = RING.open + 4;
  const x = clamp(drag ? drag.x - r.left : w / 2, edge, w - edge);
  const y = clamp(drag ? drag.now - r.top : h - edge, edge, h - edge);
  $('focus').style.transform = `translate(${x}px, ${y}px)`;
  $('focus').classList.toggle('steady', launch(open, () => 0).steady);
  $('ring').style.transform = `scale(${(RING.closed + open * (RING.open - RING.closed)) / RING.open})`;
}

// Stays up during the flight, so the strength just used can be read.
function drawPower() {
  const on = (state.phase === 'aim' && (state.power > 0 || state.charging || drag?.kind === 'pull')) || state.phase === 'fly';
  $('power').hidden = !on;
  if (!on) return;
  // Changes sides only when the finger and its ring come close.
  if (drag?.kind === 'pull') {
    const r = canvas.getBoundingClientRect();
    const reach = 76 + RING.open + 4; // the bar's far edge plus the ring
    if (drag.x - r.left < reach) $('power').classList.add('right');
    else if (r.right - drag.x < reach) $('power').classList.remove('right');
  }
  $('fill').style.clipPath = `inset(${(1 - state.power) * 100}% 0 0)`;
  const text = `${Math.round(state.power * 100)} %`;
  if ($('percent').textContent !== text) $('percent').textContent = text;
}

let last = 0;
let debt = 0;
let frames = 0;
let since = 0;

function frame(now) {
  requestAnimationFrame(frame);
  // Time spent paused or in the background is discarded, never simulated.
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;

  if (state.focus !== null) state.focus += dt;
  drawFocus();
  if (state.charging) state.power = Math.min(1, state.power + dt / 1.5);
  if (state.phase === 'fly') {
    debt += dt;
    while (debt >= 1 / table.hz) {
      table.step();
      debt -= 1 / table.hz;
    }
    updateResult();
  } else debt = 0;

  const k = state.phase === 'fly' ? debt * table.hz : 1;
  // The hand is behind the camera's lower edge: the coin enters the view when thrown.
  mine.visible = Boolean(table.coin);
  if (table.coin) place(mine, table.coin, k);
  place(theirs, table.rival, k);
  cuartaRing.position.set(theirs.position.x, 0.0015, theirs.position.z);

  const aiming = state.phase === 'aim';
  const swiping = drag?.kind === 'swipe';
  markRing.visible = aiming && (state.mode === 'aim' || swiping || state.charging || document.activeElement === canvas);
  markRing.position.set(mark.x, mark.y, 0.003);
  arc.visible = aiming && (state.power > 0 || tuning() || swiping || drag?.kind === 'pull');
  if (arc.visible) {
    // Without a chosen strength yet, preview a medium throw.
    const vel = velocity(state.power || 0.5);
    const end = (setup.from.z - COIN.radius) / -vel.z;
    const pos = arc.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const p = arcPoint(vel, (end * i) / (pos.count - 1), setup.from);
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    pos.needsUpdate = true;
  }
  // While aiming, the bonus follows the finger.
  const bonus = (aiming ? bonuses(setup.from, rivalStart.p) : state.bonus).length;
  const score = `${state.score} pts${bonus ? ` · bono +${bonus}` : ''}`;
  if ($('score').textContent !== score) $('score').textContent = score;
  drawPower();

  frameCamera(false);
  const ease = 1 - Math.exp(-dt * 5);
  camera.position.lerp(eyeGoal, ease);
  look.lerp(lookGoal, ease);
  camera.lookAt(look);
  renderer.render(scene, camera);

  frames++;
  if (now - since >= 1000) {
    const fps = Math.round((frames * 1000) / (now - since));
    const throwData = table.coin ? ` · ${state.speed.toFixed(1).replace('.', ',')} m/s` : '';
    $('data').textContent = `${fps} fps${throwData}`;
    frames = 0;
    since = now;
  }
}

try {
  await initPhysics();
  buildScene();
  new ResizeObserver(resize).observe(canvas);
  reset(true);
  resize();
  requestAnimationFrame((now) => {
    last = since = now;
    frame(now);
  });
} catch (error) {
  console.error(error);
  say('No se pudo abrir el juego. Este navegador necesita WebGL 2.');
}
