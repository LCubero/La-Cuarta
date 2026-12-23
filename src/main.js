// Input, camera and turn flow. Rules live in match.js and shot.js, physics in physics.js, looks in scene.js.
import * as THREE from 'three';
import { COIN, FROM, MARK, TILT, aimedVelocity, arcPoint, bonuses, clamp, focusOpen, launch, panBy, pullPower, swipeThrow, zoomAt } from './shot.js';
import { createTable, initPhysics, rivalShot } from './physics.js';
import { arc, buildScene, camera, cuartaRing, markRing, mine, scene, theirs } from './scene.js';

import { walk, steer } from './walk.js';
import { feet, holdCoin, measure, pointer, puff, updateEffects } from './effects.js';
import { duel, play, practice } from './match.js';
import { load, save } from './store.js';
import { audio, jolt, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const canvas = $('view');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const cm = (m) => (m * 100).toLocaleString('es-CR', { maximumFractionDigits: 1 });

const prefs = load();
let game;
let score = 0; // practice points of this visit; only the record is saved
let paused = false;
const instruction = () => state.mode === 'aim' ? 'Muévete con las huellas. Marca la pared, jala la moneda y suelta.' : 'Muévete con las huellas. Desliza de la moneda a la pared.';
const RESULTS = {
  opened: () => 'Ahí quedó la moneda.',
  touch: () => '¡La tocaste!',
  cuarta: (s) => `¡Cuarta! Quedó a ${cm(s.gap)} cm.`,
  miss: (s) => `Quedó a ${cm(s.gap)} cm. La cuarta son 20 cm.`,
  left: () => 'Se salió del patio.',
  repeat: () => 'No pegó primero en la pared. Se repite.',
  timeout: () => 'La moneda no paró. Se repite.',
};

const look = new THREE.Vector3();
const eyeGoal = new THREE.Vector3();
const lookGoal = new THREE.Vector3();
let renderer;

// --- State -----------------------------------------------------------------
const state = { phase: 'loading', mode: prefs.control, power: 0, charging: false, focus: null, hold: 0 };
const HOLD_S = 2.5; // a duel shows where the coin landed before the next turn
const mark = { x: 0, y: 0.6 };
const setup = { from: { ...FROM }, tilt: TILT };

const sides = [0, 0];
const strengths = new Map();
const playerKey = () => game.solo ? 'practice' : game.turn;
const walking = new Map();
const RELEASE_S = 0.12; // the drawn coin goes from the hand to its real path
const hand = new THREE.Vector3();
let table;
let drag = null;

const velocity = (power = state.power) => aimedVelocity(mark, power, setup.from);
// Shots that earn a bonus are the hard ones: only those need concentration.
const isHard = () => bonuses(setup.from, game.target?.p ?? { z: 0 }).length > 0;
const tuning = () => $('settings').open;
const say = (text) => {
  if ($('status').textContent !== text) $('status').textContent = text;
};

function showScore() {
  $('score').textContent = game.solo ? `${score} pts · Récord ${prefs.best}`
    : `J1: ${game.scores[0]} · J2: ${game.scores[1]} / 10`;
}

function showBoard() {
  $('turn').classList.toggle('silver', game.turn === 2);
  $('turn').textContent = game.solo ? 'Tu turno' : game.winner ? `¡Ganó J${game.winner}!`
    : `Jugador ${game.turn} · ${game.turn === 1 ? 'cobre' : 'plata'}`;
  showScore();
  $('again').hidden = !game.solo;
  $('again').disabled = state.phase !== 'done';
  $('next').disabled = false;
  $('next').hidden = !game.solo && !game.winner;
  $('next').textContent = game.solo ? 'Nueva' : 'Otra partida';
  for (const button of $('walk').querySelectorAll('button')) {
    button.disabled = state.phase !== 'aim' || (game.spot && ['closer', 'further'].includes(button.id));
  }
  $('adjust').disabled = Boolean(game.winner);
  if (!game.solo && state.phase === 'aim') setup.from.x = sides[game.turn - 1];
  if (game.spot) setup.from.z = game.spot.z;
  showDistance();
}

function reset(newRival, message = instruction()) {
  if (newRival) game = practice(rivalShot(Math.random), score);
  walking.clear();
  measure(null);
  table?.free();
  table = createTable(game.target);
  Object.assign(state, { phase: 'aim', power: 0, charging: false, focus: null, hold: 0 });
  dropDrag();
  const previous = strengths.get(playerKey());
  $('previous').hidden = previous === undefined;
  if (previous !== undefined) $('previous').style.top = `${100 * (1 - previous)}%`;
  say(message);
  showBoard();
  endCloseUp();
  frameCamera(true);
}

function start() {
  if (prefs.mode === 'practice') reset(true);
  else {
    sides.fill(0);
    strengths.delete(1);
    strengths.delete(2);
    game = duel(Math.random());
    reset(false, `El jugador ${game.turn} ganó el sorteo. Camina y abre.`);
  }
}

function throwCoin(vel) {
  state.charging = false;
  state.phase = 'fly';
  state.shooter = game.turn;
  hand.copy((game.turn === 1 ? mine : theirs).position);
  walking.clear();
  for (const button of $('walk').querySelectorAll('button')) button.disabled = true;
  strengths.set(playerKey(), state.power);
  if (!game.solo) sides[game.turn - 1] = setup.from.x;
  debt = 0;
  $('adjust').disabled = true;
  $('next').disabled = !game.solo;
  drag = null;
  endCloseUp();
  // Easy shots and control B have no ring: the coin always leaves the hand flat.
  const { steady, tilt, spin } = launch(state.focus === null ? 0 : focusOpen(state.focus), Math.random, setup.tilt);
  const ringed = state.focus !== null;
  state.focus = null;
  table.throwCoin(vel, { ...setup.from }, tilt, spin);
  say(!ringed ? 'En el aire…' : steady ? 'En el aire: ¡pulso firme!' : 'En el aire: tembló la mano.');
  $('again').disabled = !game.solo;
}

function updateResult() {
  const s = table.shot;
  if (!s.done) return void (s.invalid ? say(RESULTS.repeat()) : s.touch && say(RESULTS.touch()));
  state.phase = 'done';
  if (table.rival && s.stopped && s.wall && !s.invalid && !s.left) {
    measure(table.coin.now.p, table.rival.now.p, s.gap, s.touch);
  }
  const extra = bonuses(setup.from, game.target?.p ?? { z: 0 });
  const won = game.paid;
  game = play(game, s, table.coin.now, setup.from);
  const result = RESULTS[game.kind](s);
  if (game.award) {
    if (prefs.sound) sound(game.winner ? 'match' : game.kind === 'touch' ? 'touchWin' : 'win');
    if (game.solo) {
      score = game.scores[0];
      prefs.best = Math.max(prefs.best, score);
      save(prefs);
    }
  }
  const award = `+${game.award} pts${extra.length ? `: ${extra.join(', ')}` : ''}.`;
  if (game.winner) say(`¡Jugador ${game.winner} gana el duelo! ${award}`);
  else if (game.award) say(game.solo ? `${result} ${award}` : `J${state.shooter} gana por ${game.kind === 'touch' ? 'toque' : 'cuarta'} ${award}`);
  else say(won && (s.touch || game.kind === 'cuarta') ? `${result} Ya ganaste esta moneda.` : result);
  if (game.solo || game.winner) showBoard();
  else {
    showScore();
    state.hold = HOLD_S;
  }
}

function nextTurn() {
  const again = game.kind === 'repeat' || game.kind === 'timeout';
  reset(false, `Jugador ${game.turn}, ${again ? 'repite el tiro' : game.target ? 'acércate a la moneda' : 'te toca abrir'}.`);
}

// --- Camera ----------------------------------------------------------------
const PITCH = 0.55;
const back = new THREE.Vector3();
const right = new THREE.Vector3();
const up = new THREE.Vector3();
const point = new THREE.Vector3();
const corner = new THREE.Vector3();
function frameCamera(jump) {
  const flying = state.phase === 'fly' || state.phase === 'done';
  const close = flying && table.shot.wall && (!calm.matches || state.phase === 'done');
  const tan = (deg) => Math.tan((deg * Math.PI) / 360);
  if (close) {
    // Move closer instead of enlarging the coin: frame both coins.
    const a = table.coin.now.p;
    const b = table.rival?.now.p ?? a;
    const span = Math.max(0.64, Math.hypot(a.x - b.x, a.z - b.z) + 0.3) + a.y;
    const d = span / (2 * tan(40) * Math.min(1, camera.aspect));
    lookGoal.set((a.x + b.x) / 2, a.y / 2, (a.z + b.z) / 2);
    eyeGoal.set(lookGoal.x, lookGoal.y + d * 0.8, lookGoal.z + d * 0.6);
  } else {
    const { x, z } = setup.from;
    // Turn only as much as a narrow screen needs to keep the target in sight.
    const yaw = x * clamp(0.16 - camera.aspect * 0.07, 0.03, 0.13);
    const target = game?.target?.p;
    lookGoal.set(x * 0.56, 0.36, Math.max(z, target?.z ?? 0) * 0.68);
    back.set(Math.sin(yaw) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(yaw) * Math.cos(PITCH));
    right.set(Math.cos(yaw), 0, -Math.sin(yaw));
    up.crossVectors(back, right);
    // Minimum setback along the viewing axis for each point to fit the frustum.
    const ty = tan(40) * 0.91;
    const tx = ty * camera.aspect;
    // Reserve the bottom band for the coin in hand.
    const setback = (corner, margin = 0) => {
      const v = point.copy(corner).sub(lookGoal);
      const y = v.dot(up);
      return v.dot(back) + Math.max((Math.abs(v.dot(right)) + margin) / tx, Math.abs(y) / (y < 0 ? ty * 0.55 : ty));
    };
    const d = Math.max(
      setback(corner.set(x - 0.23, 0, z + 0.18)), setback(corner.set(x + 0.23, 0, z + 0.18)),
      setback(corner.set(-0.65, 1.5, 0)), setback(corner.set(0.65, 1.5, 0)),
      target ? setback(target, 0.23) : 0,
    );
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
  if (state.phase !== 'aim' || !game.target) return zoom(factor, 0.5, 0.5);
  point.copy(game.target.p).project(camera);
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
  // Resizing clears the canvas, and a paused game draws no more frames.
  if (paused) {
    camera.lookAt(look);
    if (state.phase === 'aim') holdCoin(game.turn === 1 ? mine : theirs, camera, state.power);
    renderer.render(scene, camera);
  }
}

// --- Input -----------------------------------------------------------------
const ray = new THREE.Raycaster();
const wallPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

function aimRay(e) {
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera({ x: ((e.clientX - r.left) / r.width) * 2 - 1, y: 1 - ((e.clientY - r.top) / r.height) * 2 }, camera);
}
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
function floorPoint(e) {
  aimRay(e);
  const hit = ray.ray.intersectPlane(floorPlane, point);
  return hit && { x: hit.x, z: hit.z };
}
// About a fingertip around the footprints, however far they are.
function onFeet(e) {
  const r = canvas.getBoundingClientRect();
  const at = (x, z) => {
    point.set(x, 0, z).project(camera);
    return [r.left + ((point.x + 1) * r.width) / 2, r.top + ((1 - point.y) * r.height) / 2];
  };
  const { x, z } = setup.from;
  const [cx, cy] = at(x, z);
  const [rx] = at(x + 0.2, z);
  return Math.abs(e.clientX - cx) < Math.max(26, Math.abs(rx - cx)) && Math.abs(e.clientY - cy) < Math.max(22, Math.abs(rx - cx) * 0.7);
}
// The coin in the hand is for throwing, even where a close view puts the footprints behind it.
function onCoin(e) {
  const r = canvas.getBoundingClientRect();
  const at = (v) => [r.left + ((v.x + 1) * r.width) / 2, r.top + ((1 - v.y) * r.height) / 2];
  const coin = game.turn === 1 ? mine : theirs;
  const [x, y] = at(point.copy(coin.position).project(camera));
  const [edge] = at(point.set(COIN.radius, 0, 0).applyQuaternion(camera.quaternion).add(coin.position).project(camera));
  return Math.hypot(e.clientX - x, e.clientY - y) < Math.max(28, Math.abs(edge - x) * 1.25);
}
function wallPoint(e) {
  aimRay(e);
  return ray.ray.intersectPlane(wallPlane, point);
}

function showDistance() {
  const { z } = setup.from;
  $('distance').textContent = `${(z / STEP).toLocaleString('es-CR', { maximumFractionDigits: 1 })} pasos\n${num(z, 2)} m`;
}

const walkKeys = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'closer', ArrowDown: 'further', a: 'left', d: 'right', w: 'closer', s: 'further' };
const keyOf = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key); // Shift and caps lock change the case
const directions = {
  left: [-1, 0], right: [1, 0], closer: [0, -1], further: [0, 1],
};
function stride(dx, dz) {
  const before = setup.from;
  setup.from = walk(before, dx, dz, game.spot);
  if (before.z !== setup.from.z) showDistance();
}

// First find your place, then throw: the feet stay still once a throw has begun.
const throwing = () => Boolean(drag) || state.charging || state.focus !== null;
function beginWalk(id, direction) {
  if (paused || tuning() || state.phase !== 'aim' || throwing() || walking.has(id)) return;
  const [x, z] = directions[direction];
  if (game.spot && z) return;
  walking.set(id, [x, z]);
  stride(x * 0.06, z * 0.06);
}

for (const direction of Object.keys(directions)) {
  const button = $(direction);
  button.onpointerdown = e => {
    if (e.button) return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    beginWalk(e.pointerId, direction);
  };
  button.onpointerup = button.onpointercancel = button.onlostpointercapture = e => walking.delete(e.pointerId);
  button.onclick = e => {
    if (e.detail) return;
    beginWalk(direction, direction);
    walking.delete(direction);
  };
}
window.addEventListener('blur', () => walking.clear());
document.addEventListener('keyup', e => {
  walking.delete(keyOf(e));
});
document.addEventListener('keydown', e => {
  if (e.key === 'Shift') for (const key of Object.keys(walkKeys)) walking.delete(key);
});

function moveMark(x, y) {
  if (Math.abs(x) > MARK.x + 0.05) say('El punto queda dentro de las rayas de la pared.');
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
      say(instruction());
    }
    pinch = readPinch();
  }
  if (pinch) return;
  if (e.button === 2 && !drag) {
    canvas.setPointerCapture(e.pointerId);
    grab = { id: e.pointerId, x: e.clientX };
    return;
  }
  if (state.hold && !e.button) return nextTurn();
  if (state.phase !== 'aim' || drag || state.charging || e.button) return;
  if (state.focus !== null) cancel();
  canvas.setPointerCapture(e.pointerId);
  // Both before wallPoint: they use the same scratch vector.
  const coin = onCoin(e);
  const grabbed = !coin && onFeet(e);
  const hit = wallPoint(e);
  const kind = grabbed ? 'feet' : state.mode === 'flick' ? 'swipe' : !coin && hit && hit.y > 0 ? 'mark' : 'pull';
  walking.clear();
  drag = { id: e.pointerId, kind, aim: mark.x, x: e.clientX, y: e.clientY, trail: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }] };
  if (kind === 'mark') moveMark(hit.x, hit.y);
  if (kind === 'feet') {
    Object.assign(drag, { from: { ...setup.from }, floor: floorPoint(e) });
    say(game.spot ? 'Arrastra las huellas hacia un lado.' : 'Arrastra las huellas a donde quieras pararte.');
  }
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
  if (!drag && e.pointerType === 'mouse') canvas.style.cursor = state.phase === 'aim' && (onCoin(e) || onFeet(e)) ? 'grab' : '';
  if (e.pointerId !== drag?.id) return;
  if (drag.kind === 'feet') {
    const floor = floorPoint(e);
    if (!floor) return;
    setup.from = walk(drag.from, floor.x - drag.floor.x, floor.z - drag.floor.z, game.spot);
    showDistance();
  } else if (drag.kind === 'mark') {
    const hit = wallPoint(e);
    if (hit) moveMark(hit.x, hit.y);
  } else if (drag.kind === 'pull') {
    mark.x = steer(drag.aim, e.clientX - drag.trail[0].x, canvas.clientWidth);
    // Near the bottom of the screen there is no room for a full pull: the edge is full strength.
    const room = (innerHeight - 6 - drag.y) / canvas.clientHeight;
    state.power = pullPower(((e.clientY - drag.y) / canvas.clientHeight) * Math.max(1, 0.25 / Math.max(room, 0.08)));
    drag.x = e.clientX;
    drag.now = e.clientY;
    // The ring starts once there is strength to throw with, and only for a hard shot.
    if (!state.power || !isHard()) state.focus = null;
    else state.focus ??= 0;
    const ready = state.focus === null ? 'Suelta para tirar.' : `Bono +${bonuses(setup.from, game.target?.p ?? { z: 0 }).length}: suelta con el aro cerrado.`;
    say(state.power ? `${ready} Sube para cancelar.` : 'Jala más hacia abajo para tirar.');
  } else {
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
$('in').addEventListener('click', () => zoomStep(1.4));
$('out').addEventListener('click', () => zoomStep(1 / 1.4));

canvas.addEventListener('pointerup', (e) => {
  lift(e);
  if (e.pointerId !== drag?.id) return;
  const { kind, trail, aim } = drag;
  drag = null;
  if (kind === 'feet') say(instruction());
  else if (kind === 'pull') {
    const vel = velocity();
    mark.x = aim;
    if (state.power) throwCoin(vel);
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

// Leaving a pull gives back the wall point the player had chosen.
function dropDrag() {
  if (drag?.kind === 'pull') mark.x = drag.aim;
  drag = null;
}
function cancel() {
  if (state.phase !== 'aim') return;
  const placing = drag?.kind === 'feet';
  dropDrag();
  Object.assign(state, { power: 0, charging: false, focus: null });
  say(placing ? instruction() : 'Tiro cancelado.');
}
canvas.addEventListener('pointercancel', (e) => {
  lift(e);
  if (drag) cancel();
});
canvas.addEventListener('blur', () => {
  for (const key of Object.keys(walkKeys)) walking.delete(key);
});
canvas.addEventListener('blur', () => !paused && (state.charging || (state.focus !== null && !drag)) && cancel());
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

function onKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === '+' || e.key === '-') return zoomStep(e.key === '+' ? 1.4 : 1 / 1.4);
  const key = keyOf(e);
  const step = directions[walkKeys[key]];
  if (!step && e.key !== ' ' && e.key !== 'Escape') return;
  e.preventDefault();
  if (state.hold && e.key === ' ' && !e.repeat) return nextTurn();
  if (step && !e.shiftKey) {
    if (!e.repeat) beginWalk(key, walkKeys[key]);
    return;
  }
  if (e.key === 'Escape') return cancel();
  if (state.phase !== 'aim' || drag) return;
  if (e.key === ' ') {
    if (e.repeat) return;
    if (state.focus !== null) return throwCoin(velocity());
    walking.clear();
    state.power = 0;
    state.charging = true;
    say('Suelta espacio para tirar. Escape cancela.');
  } else moveMark(mark.x + step[0] * 0.03, mark.y - step[1] * 0.03);
}
canvas.addEventListener('keydown', onKey);
// The arrows walk without having to select the yard first.
document.addEventListener('keydown', (e) => {
  if (e.target === canvas || paused || !game || !/^(BODY|BUTTON)$/.test(e.target.tagName) || e.target.closest('dialog')) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === '+' || e.key === '-') return onKey(e);
  if (!walkKeys[keyOf(e)] && (e.key !== ' ' || e.target !== document.body)) return;
  canvas.focus({ preventScroll: true });
  onKey(e);
});
canvas.addEventListener('keyup', (e) => {
  if (paused || e.key !== ' ' || !state.charging) return;
  if (state.mode === 'flick' || !isHard()) return throwCoin(velocity());
  // A hard shot with the keyboard: strength first, then concentration.
  state.charging = false;
  state.focus = 0;
  say('Presiona espacio con el aro cerrado. Escape cancela.');
});

function pause(on) {
  paused = on;
  walking.clear();
  last = 0;
  if (on && drag) cancel();
  pinch = grab = null;
  fingers.clear();
  $('pause').textContent = on ? 'Seguir' : 'Pausa';
  for (const el of document.querySelectorAll('main, footer, .zoom, #help, #game, #sound')) el.inert = on;
  audio(!on && prefs.sound);
  if (!on) canvas.focus({ preventScroll: true });
}
$('pause').onpointerdown = e => e.preventDefault();
$('pause').onclick = () => pause(!paused);
document.addEventListener('keyup', e => {
  if (paused && e.key === ' ' && state.charging) cancel();
});
document.addEventListener('keydown', e => {
  if (e.key.toLowerCase() === 'p' && !e.repeat && !e.ctrlKey && !e.metaKey && !$('guide').open && !tuning() && game) pause(!paused);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause(true);
});
$('help').onclick = () => {
  $('guide').showModal();
  pause(true);
};
$('guide').onclose = () => { if (!document.hidden) pause(false); };
$('sound').setAttribute('aria-pressed', prefs.sound);
$('sound').onclick = () => {
  prefs.sound = !prefs.sound;
  $('sound').setAttribute('aria-pressed', prefs.sound);
  audio(prefs.sound);
  save(prefs);
};
for (const type of ['pointerdown', 'keydown']) {
  document.addEventListener(type, () => { if (prefs.sound && !paused) audio(true); }, { once: true });
}
document.querySelector(`[name=game][value=${prefs.mode}]`).checked = true;
$('game').onchange = e => {
  prefs.mode = e.target.value;
  save(prefs);
  start();
};
// These keep the focus on the yard: losing it cancels a throw that is ready.
for (const id of ['sound', 'in', 'out']) $(id).onmousedown = (e) => e.preventDefault();
// Otherwise the next arrow key would change the mode instead of walking.
$('game').onclick = () => canvas.focus({ preventScroll: true });
$('again').onclick = () => { reset(false); canvas.focus(); };
$('next').onclick = () => { start(); canvas.focus(); };
for (const input of document.getElementsByName('mode')) {
  input.checked = input.value === prefs.control;
  input.addEventListener('change', () => {
    prefs.control = state.mode = input.value;
    save(prefs);
    if (state.phase === 'aim' || (game?.solo && state.phase === 'done')) reset(false);
  });
}

// --- Tuning ----------------------------------------------------------------
const num = (v, digits) => v.toLocaleString('es-CR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const STEP = 0.5; // metres, docs/reglas.md
const SLIDERS = {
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
  for (const id of Object.keys(SLIDERS)) if (!$(id).disabled) $(id).value = $(id).defaultValue;
  readSliders();
  if (state.phase === 'done') reset(false);
});
$('adjust').onclick = () => {
  walking.clear();
  $('settings').showModal();
};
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
const heard = () => ({ player: state.shooter, pan: clamp((table.coin.now.p.x - setup.from.x) / 3, -0.7, 0.7) });
function step() {
  if (table.shot.done) return table.step();
  const { wall, touch } = table.shot;
  const v = table.coin.body.linvel();
  const w = table.coin.body.angvel();
  table.step();
  const speed = Math.hypot(v.x, v.y, v.z);
  if (!wall && table.shot.wall) {
    puff(table.coin.now.p, 'wall', speed);
    if (prefs.sound) sound('wall', speed, heard());
  }
  if (prefs.sound && !touch && table.shot.touch) sound('touch', speed, heard());
  if (v.y < -0.15 && table.coin.body.linvel().y >= 0 && table.coin.now.p.y < 0.02) puff(table.coin.now.p, 'floor', -v.y);
  if (prefs.sound && table.shot.wall && wall && table.coin.now.p.y < 0.02) {
    const knock = jolt(v, w, table.coin.body);
    if (knock > 0.12) sound('floor', knock, heard());
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  // Time spent paused or in the background is discarded, never simulated.
  if (paused) return;
  const dt = !last ? 0 : Math.min((now - last) / 1000, 0.1);
  last = now;

  if (walking.size) {
    let dx = 0, dz = 0;
    for (const [x, z] of walking.values()) {
      dx += x;
      dz += z;
    }
    const scale = 1.35 * dt / Math.max(1, Math.hypot(dx, dz));
    stride(dx * scale, dz * scale);
  }
  if (state.focus !== null) state.focus += dt;
  drawFocus();
  if (state.charging) state.power = Math.min(1, state.power + dt / 1.5);
  if (state.phase === 'fly') {
    debt += dt;
    while (debt >= 1 / table.hz) {
      step();
      debt -= 1 / table.hz;
    }
    updateResult();
  } else debt = 0;
  if (state.hold && (state.hold = Math.max(0, state.hold - dt)) === 0) nextTurn();

  const k = state.phase === 'fly' ? debt * table.hz : 1;
  const player = table.coin ? state.shooter : game.turn;
  const [moving, target] = player === 1 ? [mine, theirs] : [theirs, mine];
  moving.visible = true;
  if (table.coin) {
    place(moving, table.coin, k);
    const t = clamp(table.shot.time / RELEASE_S, 0, 1);
    if (t < 1) moving.position.lerpVectors(hand, point.copy(moving.position), t * t * (3 - 2 * t));
  }
  target.visible = cuartaRing.visible = Boolean(table.rival);
  if (table.rival) {
    place(target, table.rival, k);
    cuartaRing.position.set(target.position.x, 0.0015, target.position.z);
  }

  const aiming = state.phase === 'aim';
  feet.visible = aiming;
  pointer.visible = aiming && Boolean(table.rival);
  if (pointer.visible) pointer.position.set(target.position.x, 0, target.position.z);
  feet.position.x = setup.from.x;
  feet.position.z = setup.from.z;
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
  drawPower();

  // The view waits while the footprints are dragged, or they would run from the finger.
  const placing = drag?.kind === 'feet';
  feet.scale.setScalar(placing ? 1.2 : 1);
  if (!placing) frameCamera(false);
  const ease = 1 - Math.exp(-dt * (aiming ? 14 : 5));
  camera.position.lerp(eyeGoal, ease);
  look.lerp(lookGoal, ease);
  camera.lookAt(look);
  if (aiming) holdCoin(moving, camera, state.power);
  updateEffects(dt, calm.matches);
  renderer.render(scene, camera);

}

try {
  await initPhysics();
  renderer = buildScene(canvas);
  new ResizeObserver(resize).observe(canvas);
  start();
  $('pause').disabled = $('game').disabled = false;
  resize();
  requestAnimationFrame((now) => {
    last = now;
    frame(now);
  });
} catch (error) {
  console.error(error);
  say('No se pudo abrir el juego. Este navegador necesita WebGL 2.');
}
