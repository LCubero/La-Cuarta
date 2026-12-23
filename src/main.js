// Input, camera and turn flow. Rules live in match.js and shot.js, physics in physics.js, looks in scene.js.
import * as THREE from 'three';
import { COIN, FROM, MARK, TILT, aimedVelocity, arcPoint, bonuses, judge, clamp, focusOpen, launch, panBy, pullPower, swipeThrow, zoomAt } from './shot.js';
import { createTable, initPhysics, rivalShot } from './physics.js';
import { startStreak, playStreak, streakTurn } from './streak.js';
import { finishDaily } from './daily.js';
import { unlocked } from './collection.js';
import { screens, face, greet, lives, flyCoin, dailyTitle, announce, hintAt } from './screens.js';
import { YARDS } from './yards.js';
import { startLevel, playLevel } from './levels.js';
import { earned } from './awards.js';
import { planShot, RIVALS } from './rival.js';
import { setCoin, setYard, arc, buildScene, camera, cuartaRing, markRing, mine, scene, theirs } from './scene.js';

import { walk, steer } from './walk.js';
import { celebrate, feet, holdCoin, measure, pointer, puff, updateEffects } from './effects.js';
import { advice, duel, play, practice } from './match.js';
import { load, save } from './store.js';
import { ambience, audio, jolt, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const canvas = $('view');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const cm = (m) => (m * 100).toLocaleString('es-CR', { maximumFractionDigits: 1 });

const prefs = load();
let game, run, rival, bot, streak, recordToBeat, day, goal;
let lesson = 0;
const hints = ['', 'Arrastra las huellas o usa una flecha.', 'Marca la pared en el círculo. Con teclado: Mayús + flecha.', 'Jala la moneda un poco hacia abajo y suelta. O mantén espacio y suelta.'];
let options = { yard: 'barrio' };
const browsing = () => !$('menu').hidden;
const fixed = () => Boolean(run);
const name = n => n === 2 && rival ? rival.name : 'Jugador ' + n;
const ui = screens(prefs, enter, home, toggleSound, leave);
let score = 0; // practice points of this visit; only the record is saved
let paused = false;
let tip = ''; // how to correct the last miss, kept in sight for the next try
function instruction() {
  if (tip) return `Corrige: ${tip[0].toLowerCase()}${tip.slice(1)}`;
  if (lesson) return hints[lesson];
  if (streak) return 'Toca o queda a 20 cm. Cada 5 monedas recuperas una vida.';
  // The hints talk about marking and pulling, which control B does not do.
  if (run) return state.mode === 'flick' && /jala|marca/i.test(run.level.hint) ? 'Desliza de la moneda a la pared.' : run.level.hint;
  return state.mode === 'aim' ? 'Muévete con las huellas. Marca la pared, jala la moneda y suelta.'
    : 'Muévete con las huellas. Desliza de la moneda a la pared.';
}
const RESULTS = {
  opened: () => 'Ahí quedó la moneda.',
  touch: () => '¡La tocaste!',
  cuarta: (s) => `¡Cuarta! Quedó a ${cm(s.gap)} cm.`,
  miss: (s) => s.gap <= 0.23 ? `¡Por poquito! A ${cm(s.gap)} cm.` : `Quedó a ${cm(s.gap)} cm. ${rival && state.shooter === 2 ? '' : advice(table.coin.now, table.rival.now)}`.trim(),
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
const playerKey = () => run ? run.level.id : streak ? 'streak' : lesson ? 'lesson' : game.solo ? 'practice' : game.turn;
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

function showScore(coin = run?.coin) {
  $('score').removeAttribute('aria-label');
  if (streak) return lives(streak, prefs.streak);
  if (lesson) {
    $('score').textContent = 'Paso ' + lesson + ' de 3';
    return;
  }
  if (run) {
    const { level, used } = run;
    $('score').textContent = `Moneda ${coin + 1} de ${level.coins.length} · Tiros: ${level.throws - used}`;
    return;
  }
  $('score').textContent = game.solo ? `${score} pts · Récord ${prefs.best}`
    : `J1: ${game.scores[0]} · ${rival?.name ?? 'J2'}: ${game.scores[1]} / ${game.goal}`;
}

function showBoard() {
  $('turn').classList.toggle('silver', game.turn === 2);
  $('goal').hidden = !run;
  if (run) $('goal').textContent = run.level.need === 'touch' ? 'Toca la moneda' : 'Toca o queda a 20 cm o menos';
  if (run) $('turn').textContent = day ? dailyTitle(day, prefs.daily) : YARDS[options.yard].name + ' · ' + run.level.name;
  else if (lesson) $('turn').textContent = 'Aprende a jugar';
  else if (streak) $('turn').textContent = 'Racha · ' + YARDS[options.yard].name;
  else if (game.solo) $('turn').textContent = 'Tu turno';
  else if (game.winner) $('turn').textContent = `¡Ganó ${name(game.winner)}!`;
  else $('turn').textContent = `${name(game.turn)} · ${game.turn === 1 ? 'cobre' : 'plata'}`;
  showScore();
  $('skip').hidden = !lesson;
  $('adjust').hidden = !!lesson;
  $('again').hidden = !!lesson || !!streak || !!run || !game.solo;
  $('again').disabled = state.phase !== 'done';
  $('next').disabled = false;
  $('next').hidden = !!lesson || !!streak || !!run || !game.solo && !game.winner;
  $('next').textContent = game.solo ? 'Nueva' : 'Otra partida';
  $('walk').hidden = fixed();
  canvas.style.cursor = '';
  for (const button of $('walk').querySelectorAll('button')) {
    button.disabled = fixed() || !!bot || state.phase !== 'aim' || (game.spot && ['closer', 'further'].includes(button.id));
  }
  $('adjust').disabled = Boolean(game.winner || bot);
  if (!game.solo && state.phase === 'aim') setup.from.x = sides[game.turn - 1];
  if (game.spot) setup.from.z = game.spot.z;
  showDistance();
}

function reset(newRival, message, glide = false) {
  if (!lesson) state.mode = prefs.control;
  message ??= instruction();
  clearEffects();
  if (newRival) game = practice(rivalShot(Math.random, options), score);
  walking.clear();
  measure(null);
  table?.free();
  table = createTable(game.target, options);
  bot = rival && game.turn === 2 ? {
    plan: planShot(rival, { ...options, target: game.target, spot: game.spot }, Math.random),
    elapsed: 0, mark: { ...mark },
  } : null;
  Object.assign(state, { phase: 'aim', power: 0, charging: false, focus: null, hold: 0 });
  dropDrag();
  const previous = strengths.get(playerKey());
  $('previous').hidden = previous === undefined;
  if (previous !== undefined) $('previous').style.top = `${100 * (1 - previous)}%`;
  greet(bot && rival, 'start');
  say(bot ? rival.name + ' prepara el tiro…' : message);
  showBoard();
  endCloseUp();
  frameCamera(!glide);
}

function soloTarget({ x, z }) {
  return practice({ p: { x, y: COIN.half, z }, q: { x: 0, y: 0, z: 0, w: 1 } }, 0);
}

function start() {
  if (run) {
    if (run.won !== null) return;
    const coin = run.level.coins[run.coin];
    const { x, z } = coin.from ?? run.level.place;
    if (coin.from && (run.used === 0 || x !== setup.from.x)) mark.x = clamp(x, -MARK.x, MARK.x);
    const glide = run.coin > 0 && (x !== setup.from.x || z !== setup.from.z);
    Object.assign(setup.from, { x, z });
    game = soloTarget(coin);
    reset(false, undefined, glide);
  } else if (lesson || streak) {
    game = soloTarget(lesson ? { x: 0, z: 0.4 } : options.coin);
    reset(false);
  } else if (prefs.mode === 'practice') reset(true);
  else {
    sides.fill(0);
    strengths.delete(1);
    strengths.delete(2);
    game = duel(Math.random(), goal);
    reset(false, `${name(game.turn)} ganó el sorteo. Camina y abre.`);
  }
}

function changeYard(next) {
  options = next;
  setYard(next.yard, next.obstacles);
  ambience(next.yard);
}

function enter({ yard, level, duel, rival: id, goal: points, tutorial, streak: endless }) {
  tip = '';
  view = { zoom: 1, x: 0, y: 0, pan: 0 };
  goal = points;
  day = level?.id.startsWith('dia-') ? level.id.slice(4) : null;
  lesson = tutorial ? 1 : 0;
  state.mode = tutorial ? 'aim' : prefs.control;
  streak = endless ? startStreak() : null;
  recordToBeat = prefs.streak;
  setCoin(1, prefs.coin);
  setCoin(2, 'cuarta');
  run = level ? startLevel(level) : null;
  rival = RIVALS.find(r => r.id === id);
  prefs.mode = duel ? 'duel' : 'practice';
  if (duel) prefs.rival = id;
  save(prefs);
  changeYard(streak ? streakTurn(0, Math.random) : { yard, obstacles: level?.obstacles ?? [] });
  Object.assign(setup.from, { x: FROM.x, z: FROM.z }, level?.place);
  Object.assign(mark, { x: 0, y: 0.6 });
  start();
  if (level?.id === 'barrio-1' && !prefs.progress[level.id]) say(state.mode === 'flick' ? 'Posición fija. Desliza de la moneda a la pared.' : 'Posición fija. Marca la pared, jala y suelta.');
  resize();
  pause(false);
}

function home() {
  bot?.plan.return();
  table?.free();
  table = null;
  bot = rival = run = streak = null;
  lesson = 0;
  view = { zoom: 1, x: 0, y: 0, pan: 0 };
  clearEffects();
  Object.assign(state, { phase: 'home', hold: 0, charging: false, focus: null, power: 0 });
  dropDrag();
  measure(null);
  game = null;
  for (const mesh of [mine, theirs, feet, pointer, cuartaRing, arc, markRing]) mesh.visible = false;
  $('power').hidden = $('focus').hidden = true;
  $('toast').textContent = '';
  Object.assign(setup.from, FROM);
  readSliders();
  changeYard({ yard: 'barrio', obstacles: [] });
  ui.index();
  endCloseUp();
  pause(false);
  resize();
  camera.lookAt(look);
}

function animateRival(dt) {
  if (!bot.shot) {
    const deadline = performance.now() + 4;
    let next;
    do next = bot.plan.next(); while (!next.done && performance.now() < deadline);
    if (!next.done) return;
    bot.shot = next.value;
    bot.from = { ...setup.from };
    bot.walk = Math.max(0.45, Math.hypot(bot.from.x - bot.shot.from.x, bot.from.z - bot.shot.from.z) / 1.35);
  }
  const { from, mark: aim, power } = bot.shot;
  bot.elapsed += dt;
  const t = bot.elapsed - bot.walk;
  for (const key of ['x', 'y', 'z']) setup.from[key] = THREE.MathUtils.lerp(bot.from[key], from[key], Math.min(1, bot.elapsed / bot.walk));
  if (t <= dt) showDistance();
  for (const key of ['x', 'y']) mark[key] = THREE.MathUtils.lerp(bot.mark[key], aim[key], clamp(t / 0.55, 0, 1));
  state.power = power * clamp((t - 0.65) / 0.85, 0, 1);
  if (t >= 1.7) throwCoin(velocity());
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
  suspense = null;
  $('hint').hidden = true;
  $('adjust').disabled = true;
  $('next').disabled = !game.solo;
  drag = null;
  endCloseUp();
  // Easy shots and control B have no ring: the coin always leaves the hand flat.
  const { steady, tilt, spin } = launch(state.focus === null ? 0 : focusOpen(state.focus), Math.random, bot ? TILT : setup.tilt);
  const ringed = state.focus !== null;
  state.focus = null;
  table.throwCoin(vel, { ...setup.from }, tilt, spin);
  say(!ringed ? 'En el aire…' : steady ? 'En el aire: ¡pulso firme!' : 'En el aire: tembló la mano.');
  $('again').disabled = !game.solo;
}

function updateResult() {
  const s = table.shot;
  if (!s.done) return void (s.invalid ? say(RESULTS.repeat()) : s.touch && say(bot ? '¡Toque!' : RESULTS.touch()));
  state.phase = 'done';
  if (table.rival && s.stopped && s.wall && !s.invalid && !s.left) {
    measure(table.coin.now.p, table.rival.now.p, s.gap, s.touch);
  }
  tip = game.solo && table.rival && judge(s) === 'miss' ? advice(table.coin.now, table.rival.now) : '';
  const owned = unlocked(prefs);
  if (streak || lesson) {
    const kind = judge(s);
    const captured = kind === 'touch' || kind === 'cuarta';
    say(RESULTS[kind](s));
    if (streak) {
      streak = playStreak(streak, s);
      prefs.streak = Math.max(streak.wins, prefs.streak);
    } else if (captured) prefs.tutorial = true;
    game.paid = captured;
    if (captured && prefs.sound) sound(kind === 'touch' ? 'touchWin' : 'win');
    record(owned, kind, captured);
    showScore();
    state.hold = HOLD_S;
    return;
  }
  if (run) {
    const before = run;
    run = playLevel(run, s);
    const captured = run.coin > before.coin;
    const kind = judge(s);
    say(kind === 'cuarta' && !captured ? '¡Cerca! Necesitas tocarla.' : RESULTS[kind](s));
    if (captured && prefs.sound) sound(kind === 'touch' ? 'touchWin' : 'win');
    if (day && run.won) prefs.daily = finishDaily(prefs.daily, day, run.stars);
    else if (run.won) prefs.progress[run.level.id] = Math.max(run.stars, prefs.progress[run.level.id] || 0);
    record(owned, kind, captured);
    showScore(before.coin);
    state.hold = HOLD_S;
    return;
  }
  const extra = bonuses(setup.from, game.target?.p ?? { z: 0 });
  const won = game.paid;
  const target = game.target;
  game = play(game, s, table.coin.now, setup.from);
  const result = RESULTS[game.kind](s);
  if (game.award) {
    if (prefs.sound) sound(game.winner ? 'match' : game.kind === 'touch' ? 'touchWin' : 'win');
    if (game.solo) {
      score = game.scores[0];
      prefs.best = Math.max(prefs.best, score);
    }
  }
  if (!bot) record(owned, game.kind, game.award > 0, target);
  else if (game.award) cheer();
  if (rival) greet(rival, game.winner ? game.winner === 1 ? 'lose' : 'win' : game.award ? 'good' : game.kind === 'opened' ? 'start' : 'miss');
  const award = `+${game.award} ${game.award === 1 ? 'pt' : 'pts'}${extra.length ? `: ${extra.join(', ')}` : ''}.`;
  if (game.winner) say(`¡${name(game.winner)} gana el duelo! ${award}`);
  else if (game.award) say(game.solo ? `${result} ${award}` : `${name(state.shooter)} gana por ${game.kind === 'touch' ? 'toque' : 'cuarta'} ${award}`);
  else say(won && (s.touch || game.kind === 'cuarta') ? `${result} Ya ganaste esta moneda.` : result);
  if (game.solo || game.winner) showBoard();
  else {
    showScore();
    state.hold = HOLD_S;
  }
}

let toastTime = 0;
function record(owned, kind, captured, target = game.target) {
  if (captured) cheer();
  prefs.counts.throws++;
  if (captured) prefs.counts.wins++;
  const event = { kind, target, shot: table.shot, gap: table.shot.gap, from: setup.from, control: state.mode,
    yard: options.yard, rival: rival?.id, stars: run?.stars, progress: prefs.progress, counts: prefs.counts };
  const fresh = [];
  function check(type) {
    const ids = earned(prefs.awards, { ...event, type });
    prefs.awards.push(...ids);
    fresh.push(...ids);
  }
  if (captured) check('throw');
  if (run?.won && !day) check('level');
  if (rival && game.winner === 1) check('duel');
  save(prefs);
  if (announce(fresh, owned, prefs)) {
    toastTime = 2.5;
    if (prefs.sound) sound('award');
  }
}

function nextTurn() {
  state.hold = 0;
  if (lesson || streak) {
    if (streak?.over || (lesson && game.paid)) {
      canvas.parentElement.inert = true;
      measure(null);
      clearEffects();
      return streak ? ui.streakEnd(streak, recordToBeat) : ui.learned();
    }
    const advance = streak && game.paid;
    if (advance) changeYard(streakTurn(streak.wins, Math.random));
    start();
    if (lesson) say('¡Otra vez! Apunta al centro y prueba con 20 % de fuerza.');
    if (advance && !calm.matches) canvas.animate([{ opacity: 0.35 }, { opacity: 1 }], 220);
    return;
  }
  if (run) {
    if (run.won === null) return start();
    if (run.won && prefs.sound) sound('stars');
    canvas.parentElement.inert = true;
    measure(null);
    clearEffects();
    ui.result(run, day);
    return;
  }
  if (bot) {
    Object.assign(setup.from, bot.from);
    Object.assign(mark, bot.mark);
  }
  const again = game.kind === 'repeat' || game.kind === 'timeout';
  reset(false, `${name(game.turn)}, ${again ? 'repite el tiro' : game.target ? 'acércate a la moneda' : 'te toca abrir'}.`);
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

function skipLesson() {
  prefs.tutorial = true;
  save(prefs);
  home();
}
$('skip').onclick = skipLesson;

function advance() {
  lesson++;
  showScore();
  say(instruction());
}
function moved(before) {
  if (lesson === 1 && (setup.from.x !== before.x || setup.from.z !== before.z)) advance();
}
function pointHint() {
  const hint = $('hint');
  hint.hidden = throwing() || state.power > 0;
  if (hint.hidden) return;
  const anchor = [null, feet, markRing, mine][lesson];
  point.copy(anchor.position).project(camera);
  const x = (1 + point.x) * canvas.clientWidth / 2;
  const y = (1 - point.y) * canvas.clientHeight / 2;
  hintAt(lesson, x, y);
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
  moved(before);
  if (before.z !== setup.from.z) showDistance();
}

// First find your place, then throw: the feet stay still once a throw has begun.
const throwing = () => Boolean(drag) || state.charging || state.focus !== null;
function beginWalk(id, direction) {
  if (fixed() || bot || browsing() || paused || tuning() || state.phase !== 'aim' || throwing() || walking.has(id)) return;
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
  if (lesson === 2) advance();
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
  if (bot || state.phase !== 'aim' || drag || state.charging || e.button) return;
  if (state.focus !== null) cancel();
  canvas.setPointerCapture(e.pointerId);
  // Both before wallPoint: they use the same scratch vector.
  const coin = onCoin(e);
  const grabbed = !fixed() && !coin && onFeet(e);
  const hit = wallPoint(e);
  const kind = grabbed ? 'feet' : state.mode === 'flick' ? 'swipe' : !coin && hit && hit.y > 0 ? 'mark' : 'pull';
  if ((lesson === 1 && !grabbed) || (lesson === 2 && kind === 'pull')) return;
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
  if (!drag && e.pointerType === 'mouse') canvas.style.cursor = state.phase === 'aim' && (onCoin(e) || (!fixed() && onFeet(e))) ? 'grab' : '';
  if (e.pointerId !== drag?.id) return;
  if (drag.kind === 'feet') {
    const floor = floorPoint(e);
    if (!floor) return;
    setup.from = walk(drag.from, floor.x - drag.floor.x, floor.z - drag.floor.z, game.spot);
    moved(drag.from);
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
  if (bot || state.phase !== 'aim') return;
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
  if (bot) return;
  if (fixed() && step && (state.phase !== 'aim' || throwing())) return;
  if (step && !e.shiftKey && !fixed()) {
    if (!e.repeat) beginWalk(key, walkKeys[key]);
    return;
  }
  if (e.key === 'Escape') return cancel();
  if (state.phase !== 'aim' || drag) return;
  if (e.key === ' ') {
    if (e.repeat || (lesson && lesson < 3)) return;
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
  if (e.target === canvas || browsing() || paused || !game || !/^(BODY|BUTTON)$/.test(e.target.tagName) || e.target.closest('dialog')) return;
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
  const changed = paused !== on;
  paused = on;
  walking.clear();
  last = 0;
  if (on && drag) cancel();
  pinch = grab = null;
  fingers.clear();
  for (const el of [canvas, $('prize')]) {
    for (const animation of el.getAnimations()) {
      if (on) animation.pause();
      else animation.play();
    }
  }
  face($('pause'), on ? 'seguir' : 'pausa', on ? 'Seguir' : 'Pausa');
  for (const el of document.querySelectorAll('main, footer, .zoom, #help, #sound')) el.inert = on || browsing();
  if (!browsing() || changed) audio(!on && prefs.sound, false);
  if (!on && !browsing()) canvas.focus({ preventScroll: true });
}
$('pause').onpointerdown = e => e.preventDefault();
$('pause').onclick = () => pause(!paused);
document.addEventListener('keyup', e => {
  if (paused && e.key === ' ' && state.charging) cancel();
});
document.addEventListener('keydown', e => {
  if (e.key.toLowerCase() === 'p' && !e.repeat && !e.ctrlKey && !e.metaKey && !$('guide').open && !tuning() && game && !browsing() && !$('leave').open) pause(!paused);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !browsing()) pause(true);
});
$('help').onclick = () => {
  $('guide').showModal();
  pause(true);
};
$('guide').onclose = () => { if (!document.hidden && !browsing()) pause(false); };
// What another tab wins or chooses is known here at once, so this one never saves it away.
window.addEventListener('storage', () => {
  Object.assign(prefs, load(), { mode: prefs.mode }); // each tab keeps the game it is playing
  showSound();
  audio(prefs.sound && !paused && !document.hidden);
  setCoin(1, prefs.coin);
  for (const input of document.getElementsByName('mode')) input.checked = input.value === prefs.control;
  // In the middle of a throw the new control waits for the next one: see reset.
  if (!lesson && state.mode !== prefs.control && state.phase === 'aim' && !drag && !state.charging && state.focus === null) {
    state.mode = prefs.control;
    if (game?.solo) say(instruction());
  }
  if (browsing() && $('challenges')) ui.index();
});
function showSound() {
  face($('sound'), prefs.sound ? 'sonido' : 'silencio', 'Sonido');
  $('sound').setAttribute('aria-pressed', prefs.sound);
}
showSound();
face($('home'), 'inicio', 'Inicio');
face($('pause'), 'pausa', 'Pausa');
face($('help'), 'ayuda', 'Cómo se juega');
$('sound').onclick = toggleSound;
document.addEventListener('click', e => {
  if (prefs.sound && !paused && e.target.closest('button, .cards label')) sound('tap');
});
function toggleSound() {
  prefs.sound = !prefs.sound;
  showSound();
  audio(prefs.sound);
  save(prefs);
};
for (const type of ['pointerdown', 'keydown']) {
  document.addEventListener(type, () => { if (prefs.sound && !paused) audio(true); }, { once: true });
}
let wasPaused;
let afterLeave;
/** Asks first when a game would be lost, then goes home and on to what was asked for. */
function leave(then = () => {}) {
  if (lesson) return skipLesson(), then();
  if (browsing() || game.winner || (game.solo && !streak && (!run || run.won !== null))) return home(), then();
  wasPaused = paused;
  afterLeave = then;
  pause(true);
  $('leave').returnValue = '';
  $('leave').showModal();
}
$('home').onclick = () => leave();
$('leave').onclose = () => {
  if ($('leave').returnValue === 'leave') {
    home();
    afterLeave();
  } else pause(wasPaused || document.hidden);
};
// These keep the focus on the yard: losing it cancels a throw that is ready.
for (const id of ['sound', 'in', 'out']) $(id).onmousedown = (e) => e.preventDefault();
$('again').onclick = () => { reset(false); canvas.focus(); };
$('next').onclick = () => { tip = ''; start(); canvas.focus(); };
for (const input of document.getElementsByName('mode')) {
  input.checked = input.value === prefs.control;
  input.addEventListener('change', () => {
    prefs.control = state.mode = input.value;
    save(prefs);
    if (state.phase === 'aim' || (game?.solo && state.phase === 'done' && !state.hold)) reset(false);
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
    if (state.phase === 'done' && !state.hold) reset(false);
  });
}
$('defaults').addEventListener('click', () => {
  for (const id of Object.keys(SLIDERS)) if (!$(id).disabled) $(id).value = $(id).defaultValue;
  readSliders();
  if (state.phase === 'done' && !state.hold) reset(false);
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

function clearEffects() {
  $('hint').hidden = true;
  $('toast').textContent = '';
  toastTime = 0;
  for (const el of [canvas, $('prize')]) for (const a of el.getAnimations()) a.cancel();
  updateEffects(1, true);
}

function cheer() {
  const p = table.rival.now.p;
  celebrate(p, !!game.winner || !!run?.won || table.shot.touch);
  if (prefs.sound && !bot) navigator.vibrate?.(28);
  if (calm.matches) return;
  const r = canvas.getBoundingClientRect();
  point.copy(p).project(camera);
  const x = r.left + (1 + point.x) * r.width / 2;
  const y = r.top + (1 - point.y) * r.height / 2;
  flyCoin(state.shooter === 1 ? 'cuarta' : prefs.coin, x, y);
}

// One short easing envelope per throw. The physics clock still ticks at table.hz.
let suspense;
function playback(dt) {
  const { shot, rival, coin } = table;
  if (calm.matches || !rival || !shot.wall || shot.invalid || suspense >= 0.58) return dt;
  if (suspense === null) {
    const v = coin.body.linvel();
    const a = coin.now.p, b = rival.now.p;
    const gap = Math.hypot(a.x - b.x, a.z - b.z) - 2 * COIN.radius;
    const speed = Math.hypot(v.x, v.y, v.z);
    if (shot.touch || a.y > 0.06 || speed < 0.08 || speed > 1.6 ||
        (Math.abs(gap - 0.2) > 0.045 && gap > 0.055)) return dt;
    suspense = 0;
  }
  suspense += dt;
  return dt * (1 - 0.62 * Math.sin(Math.PI * Math.min(1, suspense / 0.58)) ** 2);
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
  if (prefs.sound && !touch && table.shot.touch) {
    sound('touch', speed, heard());
    navigator.vibrate?.(12);
  }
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

  if (state.phase === 'home') {
    updateEffects(dt, calm.matches);
    renderer.render(scene, camera);
    return;
  }
  if (browsing()) {
    camera.lookAt(look);
    renderer.render(scene, camera);
    return;
  }
  if (toastTime && !(toastTime = Math.max(0, toastTime - dt))) $('toast').textContent = '';
  if (bot && state.phase === 'aim') animateRival(dt);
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
    debt += playback(dt);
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
  feet.visible = aiming && !fixed();
  pointer.visible = aiming && Boolean(table.rival);
  if (pointer.visible) pointer.position.set(target.position.x, 0, target.position.z);
  feet.position.x = setup.from.x;
  feet.position.z = setup.from.z;
  const swiping = drag?.kind === 'swipe';
  markRing.visible = aiming && (!!bot || state.mode === 'aim' || swiping || state.charging || document.activeElement === canvas);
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
  if (lesson && aiming) pointHint();
  updateEffects(dt, calm.matches);
  renderer.render(scene, camera);

}

try {
  await initPhysics();
  renderer = buildScene(canvas);
  new ResizeObserver(resize).observe(canvas);
  $('home').disabled = $('pause').disabled = false;
  home();
  requestAnimationFrame((now) => {
    last = now;
    frame(now);
  });
} catch (error) {
  console.error(error);
  say('No se pudo abrir el juego. Este navegador necesita WebGL 2.');
}
