import { t, locale, translatePage } from './i18n.js';
// Input, camera and turn flow. Rules live in match.js and shot.js, physics in physics.js, looks in scene.js.
import * as THREE from 'three';
import { COIN, CUARTA, FROM, MARK, TILT, aimedVelocity, arcPoint, autoMark, bonuses, judge, clamp, focusOpen, launch, panBy, pullPower, settle, swipeThrow, zoomAt } from './shot.js';
import { createTable, finish, initPhysics, rivalShot } from './physics.js';
import { ranking } from './ranking.js';
import { startStreak, playStreak, streakTurn, takeSteps } from './streak.js';
import { finishDaily } from './daily.js';
import { unlocked, wardrobe } from './collection.js';
import { add, screens, face, fillFace, soundFace, greet, stats, flyCoin, announce, hintAt } from './screens.js';
import { YARDS } from './yards.js';
import { parseFriend, canSave } from './friend.js';
import { LEVELS, startLevel, playLevel, reachable } from './levels.js';
import { earned } from './awards.js';
import { planShot, RIVALS } from './rival.js';
import { addCopy, canAdd, copies, place as positionMural, sizes } from './murals.js';
import { ICONS } from './art.js';
import { renderWall, setGraffiti, setCoin, setYard, rollObstacles, showLimits, arc, buildScene, camera, cuartaRing, markRing, mine, scene, theirs } from './scene.js';

import { walk, steer } from './walk.js';
import { prepareTrails, wearFootprint, magnify, showTrail, celebrate, clash, feet, showAim, showSteps, holdCoin, measure, pointer, puff, updateEffects } from './effects.js';
import { advice, duel, handoff, play, practice } from './match.js';
import { join, load, save, winnings } from './store.js';
import { canFill, filled, onFill, toggleFill } from './fullscreen.js';
import { ambience, audio, jolt, sound } from './sound.js';

translatePage(document);
const $ = (id) => document.getElementById(id);
const canvas = $('view');
const court = canvas.parentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const touch = matchMedia('(pointer: coarse)');
const cm = (m) => (m * 100).toLocaleString(locale, { maximumFractionDigits: 1 });

const prefs = load();
const recovered = earned(prefs.awards, { ...prefs, ...wardrobe(prefs), type: 'records' });
if (recovered.length) {
  prefs.awards.push(...recovered);
  save(prefs);
}
let game, run, rival, bot, streak, recordToBeat, day, goal;
let finishRanking, standing;
let lesson = false;
let options = { yard: 'barrio' };
const browsing = () => !$('menu').hidden;
const fixed = () => Boolean(run || lesson || (streak && !streak.walking));
const name = n => n === 2 && rival ? rival.name : t`Jugador ${n}`;
const ui = screens(prefs, enter, home, toggleSound, leave, editMural, fill, syncProgress);
let score = 0; // practice points of this visit; only the record is saved
let paused = false;
let tip = ''; // how to correct the last miss, kept in sight for the next try
function instruction() {
  if (tip) return t`Corrige: ${tip[0].toLowerCase()}${tip.slice(1)}`;
  if (lesson) return touch.matches ? t('Jala la moneda hacia abajo y suelta.')
    : t('Jala la moneda hacia abajo y suelta. Con teclado: mantén espacio y suelta.');
  if (streak) return streak.walking ? t('Camina con las huellas o las flechas. Vale por un tiro.') : t('Toca o queda a 20 cm. Cada 5 monedas ganas una vida y Pasos.');
  // The hints talk about marking and pulling, which control B does not do.
  if (run) return state.mode === 'flick' && run.level.pullHint ? t('Desliza de la moneda a la pared.') : run.level.hint;
  return state.mode === 'aim' ? t('Jala la moneda y suelta. Toca la pared si quieres afinar.')
    : t('Muévete con las huellas. Desliza de la moneda a la pared.');
}
const RESULTS = {
  opened: () => t('Ahí quedó la moneda.'),
  touch: () => t('¡La tocaste!'),
  cuarta: (s) => t`¡Cuarta! Quedó a ${cm(s.gap)} cm.`,
  miss: (s) => s.gap <= 0.23 ? t`¡Por poquito! A ${cm(s.gap)} cm.` : t`Quedó a ${cm(s.gap)} cm. ${rival && state.shooter === 2 ? '' : advice(table.coin.now, table.rival.now)}`.trim(),
  left: () => t('Se salió del patio.'),
  repeat: () => t('No pegó primero en la pared. Se repite.'),
  timeout: () => t('La moneda no paró. Se repite.'),
};

const look = new THREE.Vector3();
const eyeGoal = new THREE.Vector3();
const lookGoal = new THREE.Vector3();
let renderer;

// --- State -----------------------------------------------------------------
const state = { phase: 'loading', mode: prefs.control, power: 0, charging: false, focus: null, hold: 0 };
const HOLD_S = 2.5; // a duel shows where the coin landed before the next turn
const mark = { x: 0, y: 0.6 };
let chosen = false; // the player moved the wall point; until then it aims at the coin by itself
let aimedAt; // whose throw and which coin that choice was for
function autoAim() {
  if (!chosen && !bot && game.target) Object.assign(mark, autoMark(setup.from, game.target.p));
}
const setup = { from: { ...FROM }, tilt: TILT };

const sides = [0, 0];
const strengths = new Map();
const playerKey = () => run ? run.level.id : streak ? 'streak' : lesson ? 'lesson' : game.solo ? 'practice' : game.turn;
const walking = new Map();
const RELEASE_S = 0.12; // the drawn coin goes from the hand to its real path
const hand = new THREE.Vector3();
let table;
let obstacleClock = 0;
let drag = null;

const velocity = (power = state.power) => aimedVelocity(mark, power, setup.from);
// Shots that earn a bonus are the hard ones: only those need concentration.
const isHard = () => bonuses(setup.from, game.target?.p ?? { z: 0 }).length > 0;
const tuning = () => $('settings').open;
const modes = document.getElementsByName('mode');
function lockControls(on) {
  $('adjust').disabled = $('steps').disabled = on;
  for (const input of modes) input.disabled = on;
}
const say = (text) => {
  if ($('status').textContent !== text) $('status').textContent = text;
};

function showScore(coin = run?.coin) {
  if (lesson) return stats([]);
  if (streak) {
    return stats([
      { label: t('Vidas'), hearts: streak.lives },
      { label: t('Seguidas'), value: streak.wins, main: true },
      { label: t('Récord'), value: prefs.streak },
    ]);
  }
  if (run) {
    const left = run.level.throws - run.used;
    return stats([
      { label: t('Moneda'), value: t`${coin + 1} de ${run.level.coins.length}`, main: true },
      { label: left === 1 ? t('Último tiro') : t('Tiros quedan'), value: left, warn: left <= 1 },
      { label: t('Puedes ganar'), stars: reachable(run) },
    ]);
  }
  if (game.solo) return stats([{ label: t('Puntos'), value: score, main: true }, { label: t('Récord'), value: prefs.best }]);
  const active = state.phase === 'done' ? state.shooter : game.turn;
  stats([
    { label: t('Jugador 1'), value: game.scores[0], main: active === 1, copper: true },
    { label: t('Gana con'), value: game.goal },
    { label: name(2), value: game.scores[1], main: active === 2, silver: true },
  ]);
}

function showBoard() {
  $('turn').classList.toggle('silver', game.turn === 2);
  $('goal').hidden = !run && !lesson;
  $('goal').textContent = run?.level.need === 'touch' ? t('Toca la moneda') : t('Toca o queda a 20 cm o menos');
  if (run) $('turn').textContent = day ? t`Hoy · ${run.level.name}` : t`Reto ${LEVELS.indexOf(run.level) + 1} · ${run.level.name}`;
  else if (lesson) $('turn').textContent = t('Aprende a jugar');
  else if (streak) $('turn').textContent = t`Racha · ${YARDS[options.yard].name}`;
  else if (game.solo) $('turn').textContent = t('Práctica');
  else if (game.winner) $('turn').textContent = t`¡Ganó ${name(game.winner)}!`;
  else $('turn').textContent = t`Turno de ${name(game.turn)}`;
  showScore();
  $('skip').hidden = !lesson;
  $('adjust').hidden = $('modes').hidden = !!lesson;
  $('steps').hidden = !streak?.steps || streak.walking;
  $('steps').textContent = t`Pasos · ${streak?.steps}`;
  $('again').hidden = !!lesson || !!streak || !!run || !game.solo;
  $('again').disabled = state.phase !== 'done';
  $('next').disabled = false;
  $('next').hidden = !!lesson || !!streak || !!run || !game.solo && !game.winner;
  $('next').textContent = game.solo ? t('Nueva') : t('Otra partida');
  $('walk').hidden = fixed();
  canvas.style.cursor = '';
  for (const button of $('walk').querySelectorAll('button')) {
    button.disabled = fixed() || !!bot || state.phase !== 'aim' || (game.spot && ['closer', 'further'].includes(button.id));
  }
  lockControls(Boolean(game.winner || bot));
  if (!game.solo && state.phase === 'aim') setup.from.x = sides[game.turn - 1];
  if (game.spot) setup.from.z = game.spot.z;
  showDistance();
}

function reset(newRival, message, glide = false) {
  $('ruler').hidden = true;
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
  dress();
  Object.assign(state, { phase: 'aim', power: 0, charging: false, focus: null, hold: 0 });
  dropDrag();
  const goal = `${game.turn} ${game.target?.p.x} ${game.target?.p.z}`;
  if (goal !== aimedAt) chosen = false;
  aimedAt = goal;
  const previous = strengths.get(playerKey());
  $('previous').hidden = previous === undefined;
  if (previous !== undefined) $('previous').style.top = `${100 * (1 - previous)}%`;
  greet(bot && rival, 'start');
  say(bot ? game.kind ? t`${rival.name} prepara el tiro… Toca el patio para adelantar.`
    : t`${rival.name} ganó el sorteo. Toca el patio para adelantar.` : message);
  showBoard();
  autoAim();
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
    const glide = run.coin > 0 && (x !== setup.from.x || z !== setup.from.z);
    Object.assign(setup.from, { x, z });
    game = soloTarget(coin);
    reset(false, undefined, glide);
  } else if (lesson || streak) {
    if (fixed()) Object.assign(setup.from, { x: FROM.x, z: FROM.z });
    game = soloTarget(lesson ? { x: 0, z: 0.4 } : options.coin);
    reset(false);
  } else if (prefs.mode === 'practice') reset(true);
  else {
    sides.fill(0);
    strengths.delete(1);
    strengths.delete(2);
    game = duel(Math.random(), goal);
    reset(false, t`${name(game.turn)} ganó el sorteo. Camina y abre.`);
  }
}

function changeYard(next) {
  options = next;
  obstacleClock = 0;
  setYard(next.yard, next.obstacles);
  ambience(next.yard);
}

function invitation() {
  if (!browsing() || editing || document.querySelector('dialog[open]')) return;
  const friend = parseFriend(location.hash);
  if (!friend) return;
  ui.invite(friend);
  history.replaceState(history.state, '', location.pathname + location.search);
}

/** Everyone plays with their own coin and footprints; two people share the footprints. */
function dress() {
  setCoin(1, prefs.coin);
  setCoin(2, rival?.coin ?? 'cuarta');
  if (bot) wearFootprint(rival.footprint, prefs.footprint);
  else wearFootprint(prefs.footprint, rival?.footprint);
}

let opponent = null;
let saves = true;
let entered; // what was asked for, to start it over
function enter(choice) {
  const { yard, level, friend = null, duel, rival: id, goal: points, tutorial, streak: endless } = choice;
  entered = choice;
  bot?.plan.return(); // a game may be left from its menu
  tip = '';
  view = { zoom: 1, x: 0, y: 0, pan: 0 };
  opponent = friend;
  saves = canSave(friend, prefs.progress);
  goal = points;
  day = level?.id.startsWith('dia-') ? level.id.slice(4) : null;
  lesson = Boolean(tutorial);
  state.mode = tutorial ? 'aim' : prefs.control;
  streak = endless ? startStreak() : null;
  finishRanking = endless ? ranking.start() : null;
  standing = null;
  recordToBeat = prefs.streak;
  setGraffiti(prefs.murals);
  run = level ? startLevel(level) : null;
  rival = RIVALS.find(r => r.id === id);
  if (rival) wearFootprint(rival.footprint, prefs.footprint); // painted now, not when its turn comes
  prefs.mode = duel ? 'duel' : 'practice';
  if (duel) prefs.rival = id;
  save(prefs);
  changeYard(streak ? streakTurn(0, Math.random) : { yard, obstacles: level?.obstacles ?? [] });
  Object.assign(setup.from, { x: FROM.x, z: FROM.z }, level?.place);
  Object.assign(mark, { x: 0, y: 0.6 });
  aimedAt = null;
  start();
  if (level?.id === 'barrio-1' && !prefs.progress[level.id]) say(state.mode === 'flick' ? t('Posición fija. Desliza de la moneda a la pared.') : t('Posición fija. Jala la moneda y suelta.'));
  resize();
  pause(false);
}

function home() {
  syncProgress();
  bot?.plan.return();
  table?.free();
  table = null;
  bot = rival = run = streak = null;
  lesson = false;
  view = { zoom: 1, x: 0, y: 0, pan: 0 };
  clearEffects();
  Object.assign(state, { phase: 'home', hold: 0, charging: false, focus: null, power: 0 });
  dropDrag();
  measure(null);
  game = null;
  setGraffiti(null);
  for (const mesh of [mine, theirs, feet, pointer, cuartaRing, arc, markRing]) mesh.visible = false;
  showAim(false, mark, true);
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
    const deadline = performance.now() + (bot.rush ? 10 : 4);
    let next;
    do next = bot.plan.next(); while (!next.done && performance.now() < deadline);
    if (!next.done) return;
    bot.shot = next.value;
    bot.from = { ...setup.from };
    bot.walk = Math.max(0.45, Math.hypot(bot.from.x - bot.shot.from.x, bot.from.z - bot.shot.from.z) / 1.35);
  }
  const { from, mark: aim, power } = bot.shot;
  bot.elapsed += dt;
  if (bot.rush) bot.elapsed = bot.walk + 2;
  const t = bot.elapsed - bot.walk;
  for (const key of ['x', 'y', 'z']) setup.from[key] = THREE.MathUtils.lerp(bot.from[key], from[key], Math.min(1, bot.elapsed / bot.walk));
  if (t <= dt) showDistance();
  for (const key of ['x', 'y']) mark[key] = THREE.MathUtils.lerp(bot.mark[key], aim[key], clamp(t / 0.55, 0, 1));
  state.power = power * clamp((t - 0.65) / 0.85, 0, 1);
  if (t >= 1.7) throwCoin(velocity());
}

function throwCoin(vel) {
  if (passing) $('toast').textContent = '';
  state.charging = false;
  state.phase = 'fly';
  state.skip = false;
  state.shooter = game.turn;
  hand.copy((game.turn === 1 ? mine : theirs).position);
  walking.clear();
  for (const button of $('walk').querySelectorAll('button')) button.disabled = true;
  strengths.set(playerKey(), state.power);
  if (!game.solo) sides[game.turn - 1] = setup.from.x;
  debt = 0;
  suspense = null;
  $('hint').hidden = true;
  lockControls(true);
  $('next').disabled = !game.solo;
  drag = null;
  endCloseUp();
  // Easy shots and swipes have no ring: the coin always leaves the hand flat.
  const { steady, tilt, spin } = launch(state.focus === null ? 0 : focusOpen(state.focus), Math.random, bot ? TILT : setup.tilt);
  const ringed = state.focus !== null;
  state.focus = null;
  table.throwCoin(vel, { ...setup.from }, tilt, spin, obstacleClock);
  say(!ringed ? t('En el aire…') : steady ? t('En el aire: ¡pulso firme!') : t('En el aire: tembló la mano.'));
  $('again').disabled = !game.solo;
}

function updateResult() {
  const s = table.shot;
  if (!s.done) {
    if (s.invalid) say(RESULTS.repeat());
    else if (s.touch) say(bot ? t('¡Toque!') : RESULTS.touch());
    else if (s.wall && s.time > 1.5) say(t('Toca el patio o pulsa espacio para adelantar.'));
    return;
  }
  obstacleClock += s.time;
  state.phase = 'done';
  landed = performance.now();
  if (table.rival && s.stopped && s.wall && !s.invalid && !s.left) {
    measure(table.coin.now.p, table.rival.now.p, s.gap, s.touch);
    // The spread hand spans 100 SVG units, one cuarta: it is only shown for what fits on the drawing.
    const gap = s.touch ? 0 : s.gap;
    // In a duel the ruler would cover the active player's score.
    if (game.solo && gap <= 0.31) {
      $('gap-marker').setAttribute('cx', 4 + gap * 500);
      $('gap-value').textContent = s.touch ? t('¡Moneda con moneda!') : gap <= CUARTA + 1e-9 ? t('¡Cabe en la cuarta!') : t`Faltaron ${cm(gap - CUARTA)} cm`;
      $('ruler').hidden = false;
      rulerTime = HOLD_S;
    }
  }
  tip = game.solo && table.rival && judge(s) === 'miss' ? advice(table.coin.now, table.rival.now) : '';
  const owned = unlocked(prefs);
  if (streak || lesson) {
    const kind = judge(s);
    const captured = kind === 'touch' || kind === 'cuarta';
    const had = streak?.steps;
    say(RESULTS[kind](s));
    if (streak) {
      streak = playStreak(streak, s);
      if (streak.over && finishRanking) standing = finishRanking(streak.wins);
      if (streak.steps > had) say(t`${RESULTS[kind](s)} Ganaste Pasos: camina en un tiro.`);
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
    say(kind === 'cuarta' && !captured ? t('¡Cerca! Necesitas tocarla.') : RESULTS[kind](s));
    if (captured && prefs.sound) sound(kind === 'touch' ? 'touchWin' : 'win');
    if (day && run.won) prefs.daily = finishDaily(prefs.daily, day, run.stars);
    else if (saves && run.won) prefs.progress[run.level.id] = Math.max(run.stars, prefs.progress[run.level.id] || 0);
    if (saves) record(owned, kind, captured);
    else if (captured) cheer();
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
  const bonus = extra.length ? `: ${extra.join(', ')}` : '';
  const award = game.award === 1 ? t`+1 pt${bonus}.` : t`+${game.award} pts${bonus}.`;
  if (game.winner) say(t`¡${name(game.winner)} gana el duelo! ${award}`);
  else if (game.award) say(game.solo ? `${result} ${award}` : game.kind === 'touch' ? t`${name(state.shooter)} gana por toque ${award}` : t`${name(state.shooter)} gana por cuarta ${award}`);
  else say(won && (s.touch || game.kind === 'cuarta') ? t`${result} Ya ganaste esta moneda.` : result);
  if (game.solo || game.winner) showBoard();
  else {
    showScore();
    state.hold = HOLD_S;
  }
}

let toastTime = 0, rulerTime = 0, passing = false;
function record(owned, kind, captured, target = game.target) {
  if (captured) cheer();
  prefs.counts.throws++;
  if (captured) prefs.counts.wins++;
  if (captured && kind === 'touch') prefs.counts.touches++;
  if (rival && game.winner === 1) prefs.counts.duels++;
  const event = { ...wardrobe(prefs), coin: table.coin.now, other: table.rival?.now,
    kind, target, shot: table.shot, gap: table.shot.gap, from: setup.from, control: state.mode,
    streak: prefs.streak, daily: prefs.daily,
    yard: options.yard, rival: rival?.id, stars: run?.stars, progress: prefs.progress, counts: prefs.counts };
  const fresh = [];
  function check(type) {
    const ids = earned(prefs.awards, { ...event, type });
    prefs.awards.push(...ids);
    fresh.push(...ids);
  }
  check('records');
  if (captured) check('throw');
  if (run?.won && !day) check('level');
  if (rival && game.winner === 1) check('duel');
  save(prefs);
  if (announce(fresh, owned, prefs)) {
    toastTime = 2.5;
    if (prefs.sound) sound('award');
  }
}

// Each tap ends one wait: the rival getting ready, or the coin in the air. A stray second tap right after throwing does not count.
const waiting = () => state.phase === 'fly' || (bot && state.phase === 'aim');
// Practice, or a finished duel: nothing else happens until the player chooses.
const settled = () => state.phase === 'done' && !state.hold && !browsing() && Boolean(game?.solo || game?.winner);
let landed = 0; // when the last throw ended: the tap that hurried it does not open the menu too
function skip() {
  if (!waiting()) return; // the wait ended while the finger was still down
  if (state.phase !== 'fly') bot.rush = true;
  else if (table.shot.time > 0.3) state.skip = true;
}

function nextTurn() {
  $('ruler').hidden = true;
  state.hold = 0;
  if (lesson || streak) {
    if (streak?.over || (lesson && game.paid)) {
      canvas.parentElement.inert = true;
      measure(null);
      clearEffects();
      return streak ? ui.streakEnd(streak, recordToBeat, standing) : ui.learned();
    }
    const advance = streak && game.paid;
    if (advance) changeYard(streakTurn(streak.wins, Math.random));
    start();
    if (advance && !calm.matches) canvas.animate([{ opacity: 0.35 }, { opacity: 1 }], 220);
    return;
  }
  if (run) {
    if (run.won === null) return start();
    if (run.won && prefs.sound) sound('stars');
    canvas.parentElement.inert = true;
    measure(null);
    clearEffects();
    ui.result(run, day, opponent, saves);
    return;
  }
  if (bot) {
    Object.assign(setup.from, bot.from);
    Object.assign(mark, bot.mark);
  }
  const again = game.kind === 'repeat' || game.kind === 'timeout';
  if (handoff(game, state.shooter, rival)) {
    reset(false, game.target ? t`${name(game.turn)}: acércate a la moneda.` : t`${name(game.turn)}: te toca abrir.`);
    $('toast').textContent = t`Pasa el dispositivo · ${name(game.turn)}`;
    passing = true;
    toastTime = HOLD_S;
    return;
  }
  reset(false, again ? t`${name(game.turn)}, repite el tiro.`
    : game.target ? t`${name(game.turn)}, acércate a la moneda.` : t`${name(game.turn)}, te toca abrir.`);
}

// --- Camera ----------------------------------------------------------------
const PITCH = 0.55;
const back = new THREE.Vector3();
const right = new THREE.Vector3();
const up = new THREE.Vector3();
const point = new THREE.Vector3();
const corner = new THREE.Vector3();
function frameCamera(jump) {
  if (state.phase === 'home') {
    // From across the yard: the houses, the mountains and the sky behind the menus.
    const wide = camera.aspect > 1;
    eyeGoal.set(0, 1.7, wide ? 5.4 : 7.4);
    lookGoal.set(0, wide ? 1.75 : 1.35, 0);
    camera.position.copy(eyeGoal);
    look.copy(lookGoal);
    return;
  }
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
let looking = 0; // seconds a wheel or trackpad look lasts: it has no release
function applyView() {
  const { clientWidth: w, clientHeight: h } = court;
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
// Moving the view is only for looking: once released it goes back to where the player throws from.
function returnView(dt) {
  looking = Math.max(0, looking - dt);
  if (pinch || grab || looking) return;
  const next = settle(view, calm.matches ? 1 : 1 - Math.exp(-dt * 9));
  if (next === view) return;
  view = next;
  applyView();
}
// A close or moved view would lose the flying coin. A wide view is kept.
function endCloseUp() {
  if (view.zoom <= 1) return pan(-view.pan);
  view = { zoom: 1, x: 0, y: 0, pan: 0 };
  applyView();
}

let editing;
function editMural(item, finish) {
  const { id: design, name } = item;
  const keys = () => copies(prefs.murals, design);
  let id = keys()[0] ?? addCopy(prefs.murals, design);
  if (!id) return finish();
  const wall = $('wall');
  const lens = new THREE.OrthographicCamera();
  const frame = $('stencil');
  let current = prefs.murals[id];
  let grab;
  const points = new Map();
  let scale;
  function update() {
    const { x, y, size } = current;
    setGraffiti({ ...prefs.murals, [id]: current }, id);
    const side = size * scale;
    const left = wall.clientWidth / 2 + x * scale;
    const top = wall.clientHeight / 2 + (MARK.maxY / 2 - y) * scale;
    const turn = current.turn ?? 0;
    Object.assign(frame.style, {
      width: side + 'px', height: side + 'px', rotate: turn + 'deg',
      left: left + 'px', top: top + 'px',
    });
    const angle = (turn + 45) * Math.PI / 180;
    const reach = Math.max(50, side / Math.SQRT2 + 19);
    for (const [handle, direction] of [[$('resize-mark'), 1], [$('turn-mark'), -1]]) {
      handle.style.left = clamp(left + direction * reach * Math.cos(angle), 24, wall.clientWidth - 24) + 'px';
      handle.style.top = clamp(top + direction * reach * Math.sin(angle), 24, wall.clientHeight - 28) + 'px';
    }
    $('resize-mark').firstElementChild.style.rotate = turn + 'deg';
    $('smaller').disabled = size === sizes[0];
    $('larger').disabled = positionMural(0, 1, 9, current.turn).size <= size;
    if (document.activeElement === document.body) wall.focus();
  }
  function selectCopy(key) {
    grab = null;
    id = key;
    current = prefs.murals[id];
    controls();
    update();
    commit();
  }
  function controls() {
    const list = keys();
    $('choose').textContent = list.length > 1 ? t`Copia ${list.indexOf(id) + 1} de ${list.length} · Cambiar` : t`Copia ${list.indexOf(id) + 1} de ${list.length}`;
    $('choose').disabled = list.length < 2;
    $('duplicate').disabled = !canAdd(prefs.murals, design);
    $('duplicate').textContent = list.length === 5 ? t('Máx. 5 copias') : $('duplicate').disabled ? t('Pared llena (12)') : t('Añadir copia');
  }
  function layout() {
    scale = Math.min((wall.clientWidth - 68) / (2 * MARK.x), (wall.clientHeight - 68) / MARK.maxY);
    const margin = (wall.clientHeight - MARK.maxY * scale) / 2;
    canvas.style.clipPath = 'inset(' + Math.max(0, margin - 0.45 * scale) + 'px 0 ' +
      (canvas.clientHeight - wall.clientHeight + margin) + 'px 0)';
    const half = wall.clientWidth / (2 * scale);
    const top = wall.clientHeight / (2 * scale);
    Object.assign(lens, { left: -half, right: half, top, bottom: top - canvas.clientHeight / scale });
    lens.position.set(0, MARK.maxY / 2, 4);
    lens.updateProjectionMatrix();
    update();
  }
  function commit() {
    const { x, y, size } = current;
    prefs.murals[id] = current;
    save(prefs);
    $('position').textContent = t`${name}: ${Math.round((x + MARK.x) * 100)} cm desde la izquierda, altura ${Math.round(y * 100)} cm, tamaño ${Math.round(size * 100)} cm, giro ${current.turn ?? 0}°.`;
  }
  function close(remove) {
    if (remove) {
      grab = null;
      delete prefs.murals[id];
      if (keys().length) return selectCopy(keys()[0]);
      save(prefs);
    } else if (grab) commit();
    wall.classList.remove('touching');
    observer.disconnect();
    canvas.style.clipPath = '';
    editing = null;
    $('editor').hidden = true;
    setGraffiti(game && prefs.murals);
    renderer.render(scene, camera);
    finish();
  }
  function adjust(step, degrees = 0) {
    const size = step ? Math.round((current.size + step * 0.05) * 100) / 100 : current.size;
    current = positionMural(current.x, current.y, size, (current.turn ?? 0) + degrees);
    update();
    commit();
  }
  function measure() {
    const [a, b] = points.values();
    const dx = a.clientX - (b?.clientX ?? grab.cx);
    const dy = a.clientY - (b?.clientY ?? grab.cy);
    return { dx, dy, distance: Math.hypot(dx, dy), angle: Math.atan2(dy, dx) };
  }
  function begin(mode) {
    const box = frame.getBoundingClientRect();
    grab = { mode, start: current, cx: box.left + box.width / 2, cy: box.top + box.height / 2 };
    grab.origin = measure();
  }
  wall.onpointerdown = e => {
    if (e.button !== 0 || points.size >= 2) return;
    const handle = e.target.closest('.handle');
    if (!handle && e.target !== frame && e.pointerType !== 'touch') return;
    wall.setPointerCapture(e.pointerId);
    points.set(e.pointerId, e);
    wall.classList.toggle('touching', e.pointerType === 'touch');
    begin(points.size === 2 ? 'pinch' : handle?.id ?? (e.target === frame ? 'move' : 'wait'));
  };
  wall.onpointermove = e => {
    if (!grab || !points.has(e.pointerId)) return;
    points.set(e.pointerId, e);
    const { start, mode, origin } = grab;
    if (mode === 'wait') return;
    const now = measure();
    let { x, y, size, turn = 0 } = start;
    if (mode === 'move') {
      x += (now.dx - origin.dx) / scale;
      y -= (now.dy - origin.dy) / scale;
    } else {
      if (mode === 'pinch') size *= now.distance / Math.max(1, origin.distance);
      if (mode === 'resize-mark') size += (now.distance - origin.distance) * Math.SQRT2 / scale;
      if (mode !== 'resize-mark') turn += (now.angle - origin.angle) * 180 / Math.PI;
    }
    current = positionMural(x, y, size, turn);
    update();
  };
  wall.onpointerup = wall.onpointercancel = wall.onlostpointercapture = e => {
    if (!points.delete(e.pointerId) || !editing) return;
    if (points.size) return begin('move');
    wall.classList.remove('touching');
    grab = null;
    commit();
  };
  $('editor').onkeydown = e => {
    const moves = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowRight: [1, 0], ArrowLeft: [-1, 0] };
    if (moves[e.key]) {
      const [dx, dy] = moves[e.key];
      current = positionMural(current.x + dx * 0.05, current.y + dy * 0.05, current.size, current.turn);
      update();
      commit();
    } else if (e.key === '+' || e.key === '=') adjust(1);
    else if (e.key === '-') adjust(-1);
    else if (e.key.toLowerCase() === 'q') adjust(0, -15);
    else if (e.key.toLowerCase() === 'e') adjust(0, 15);
    else if (e.key === 'Escape') close(false);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  $('smaller').onclick = () => adjust(-1);
  $('larger').onclick = () => adjust(1);
  $('left-turn').onclick = () => adjust(0, -15);
  $('right-turn').onclick = () => adjust(0, 15);
  $('choose').onclick = () => {
    const list = keys();
    selectCopy(list[(list.indexOf(id) + 1) % list.length]);
  };
  $('duplicate').onclick = () => selectCopy(addCopy(prefs.murals, design));
  controls();
  $('remove').onclick = () => close(true);
  $('done').onclick = () => close(false);
  editing = {
    draw: () => renderWall(renderer, lens),
    sync() {
      if (!prefs.murals[id]) {
        grab = null;
        return close(false);
      }
      if (!grab) current = prefs.murals[id];
      controls();
      update();
    },
  };
  $('editor').hidden = false;
  $('wall-name').textContent = t`Colocar: ${name}`;
  wall.setAttribute('aria-label', name);
  wall.focus();
  const observer = new ResizeObserver(layout);
  observer.observe(wall);
  layout();
  commit();
}

// Keep all projections and input in the unobstructed court. Only the final
// render extends that same frustum behind the two floating control bands.
let topBand = 0, leftBand = 0;
function paintCourt() {
  showLimits(!browsing());
  const v = camera.view;
  if (!v?.enabled) return renderer.render(scene, camera);
  const { fullWidth, fullHeight, offsetX, offsetY, width, height } = v;
  const scale = height / fullHeight;
  camera.setViewOffset(fullWidth, fullHeight, offsetX - leftBand * scale, offsetY - topBand * scale,
    canvas.clientWidth * scale, canvas.clientHeight * scale);
  renderer.render(scene, camera);
  camera.setViewOffset(fullWidth, fullHeight, offsetX, offsetY, width, height);
}

function resize() {
  const { clientWidth: w, clientHeight: h } = court;
  if (!w || !h) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  arc.material.size = dotGap() * 0.6; // three.js already counts the pixel ratio
  const safe = court.getBoundingClientRect(), screen = canvas.getBoundingClientRect();
  topBand = safe.top - screen.top;
  leftBand = safe.left - screen.left;
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  if (editing || (paused && browsing())) return;
  if (paused && camera.aspect === w / h) return paintCourt();
  camera.aspect = w / h;
  applyView();
  frameCamera(true);
  // Resizing clears the canvas, and a paused game draws no more frames.
  if (paused) {
    camera.lookAt(look);
    if (state.phase === 'aim') holdCoin(game.turn === 1 ? mine : theirs, camera, state.power);
    paintCourt();
  }
}

function skipLesson() {
  prefs.tutorial = true;
  save(prefs);
  home();
}
$('skip').onclick = skipLesson;

function pointHint() {
  const hint = $('hint');
  hint.hidden = throwing() || state.power > 0;
  if (hint.hidden) return;
  point.copy(mine.position).project(camera);
  const x = (1 + point.x) * court.clientWidth / 2;
  const y = (1 - point.y) * court.clientHeight / 2;
  hintAt(x, y);
}

// --- Input -----------------------------------------------------------------
const ray = new THREE.Raycaster();
const wallPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

function aimRay(e) {
  const r = court.getBoundingClientRect();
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
  const r = court.getBoundingClientRect();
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
  const r = court.getBoundingClientRect();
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
  $('distance').textContent = t`${(z / STEP).toLocaleString(locale, { maximumFractionDigits: 1 })} pasos\n${num(z, 2)} m`;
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
  autoAim();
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
  chosen = true;
  if (Math.abs(x) > MARK.x + 0.05) say(t('El punto queda dentro de las rayas de la pared.'));
  mark.x = clamp(x, -MARK.x, MARK.x);
  mark.y = clamp(y, MARK.minY, MARK.maxY);
}

// Two fingers zoom and move the view; they never throw.
const fingers = new Map();
let pinch = null;
let grab = null; // right mouse button: move the view
let tap = null; // a still finger during the flight skips; a pinch or a slide does not
function readPinch() {
  const r = court.getBoundingClientRect();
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
  const ended = settled() && performance.now() - landed > 400;
  asks = false;
  tap = (waiting() || ended) && !e.button && fingers.size === 1 ? { id: e.pointerId, x: e.clientX, y: e.clientY, ended } : null;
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
  walking.clear();
  drag = { id: e.pointerId, kind, aim: mark.x, x: e.clientX, y: e.clientY, trail: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }] };
  if (kind === 'mark') moveMark(hit.x, hit.y);
  if (kind === 'feet') {
    Object.assign(drag, { from: { ...setup.from }, floor: floorPoint(e) });
    say(game.spot ? t('Arrastra las huellas hacia un lado.') : t('Arrastra las huellas a donde quieras pararte.'));
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (e.pointerId === tap?.id && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 12) tap = null;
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
    pan((grab.x - e.clientX) / court.clientWidth / view.zoom);
    grab.x = e.clientX;
    return;
  }
  if (!drag && e.pointerType === 'mouse') canvas.style.cursor = state.phase === 'aim' && (onCoin(e) || (!fixed() && onFeet(e))) ? 'grab' : '';
  if (e.pointerId !== drag?.id) return;
  if (drag.kind === 'feet') {
    const floor = floorPoint(e);
    if (!floor) return;
    setup.from = walk(drag.from, floor.x - drag.floor.x, floor.z - drag.floor.z, game.spot);
    showDistance();
    autoAim();
  } else if (drag.kind === 'mark') {
    const hit = wallPoint(e);
    if (hit) moveMark(hit.x, hit.y);
  } else if (drag.kind === 'pull') {
    mark.x = steer(drag.aim, e.clientX - drag.trail[0].x, court.clientWidth);
    // Near the bottom of the screen there is no room for a full pull: the edge is full strength.
    const room = (innerHeight - 6 - drag.y) / court.clientHeight;
    state.power = pullPower(((e.clientY - drag.y) / court.clientHeight) * Math.max(1, 0.25 / Math.max(room, 0.08)));
    drag.x = e.clientX;
    drag.now = e.clientY;
    // The ring starts once there is strength to throw with, and only for a hard shot.
    if (!state.power || !isHard()) state.focus = null;
    else state.focus ??= 0;
    const ready = state.focus === null ? t('Suelta para tirar.') : t`Bono +${bonuses(setup.from, game.target?.p ?? { z: 0 }).length}: suelta con el aro cerrado.`;
    say(state.power ? t`${ready} Sube para cancelar.` : t('Jala más hacia abajo para tirar.'));
  } else {
    const hit = wallPoint(e);
    if (hit) moveMark(hit.x, hit.y);
    drag.trail.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
  }
});

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (drag) return;
  looking = 0.7;
  const r = court.getBoundingClientRect();
  const unit = e.deltaMode ? 33 : 1;
  // Shift and wheel, or a sideways trackpad move, shifts the view.
  const sideways = e.shiftKey ? e.deltaX || e.deltaY : e.deltaX;
  if (Math.abs(sideways) > Math.abs(e.shiftKey ? 0 : e.deltaY)) return pan((sideways * unit) / r.width / view.zoom);
  const pixels = e.deltaY * unit;
  zoom(Math.exp(-clamp(pixels, -200, 200) * 0.002), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
}, { passive: false });
$('in').addEventListener('click', () => zoomStep(1.4));
$('out').addEventListener('click', () => zoomStep(1 / 1.4));

// On the click and not before: on a phone, a menu opened by the finger going up would take that same click.
let asks = false;
canvas.addEventListener('click', () => {
  if (asks && settled()) after();
  asks = false;
});
canvas.addEventListener('pointerup', (e) => {
  lift(e);
  if (e.pointerId === tap?.id) {
    if (tap.ended) asks = true;
    else skip();
  }
  tap = null;
  if (e.pointerId !== drag?.id) return;
  const { kind, trail, aim } = drag;
  drag = null;
  if (kind === 'feet') say(instruction());
  else if (kind === 'pull') {
    const vel = velocity();
    mark.x = aim;
    if (state.power) throwCoin(vel);
    else say(t('Jala la moneda hacia abajo y suelta, como una resortera.'));
  } else if (kind === 'swipe') {
    const end = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    const thrown = swipeThrow([...trail, end], court.clientHeight, () => wallPoint(e));
    if (!thrown) return say(t('Muy suave. Desliza más rápido hacia arriba.'));
    if (thrown.mark) moveMark(thrown.mark.x, thrown.mark.y);
    chosen = false; // a swipe aims anew every time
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
  say(placing ? instruction() : t('Tiro cancelado.'));
}
canvas.addEventListener('pointercancel', (e) => {
  lift(e);
  tap = null;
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
  if (!step && e.key !== ' ') return;
  e.preventDefault();
  if (state.hold && e.key === ' ' && !e.repeat) return nextTurn();
  if (waiting() && e.key === ' ') return e.repeat ? undefined : skip();
  if (settled() && e.key === ' ') return e.repeat || performance.now() - landed < 400 ? undefined : after();
  if (bot) return;
  if (fixed() && step && (state.phase !== 'aim' || throwing())) return;
  if (step && !e.shiftKey && !fixed()) {
    if (!e.repeat) beginWalk(key, walkKeys[key]);
    return;
  }
  if (state.phase !== 'aim' || drag) return;
  if (e.key === ' ') {
    if (e.repeat) return;
    if (state.focus !== null) return throwCoin(velocity());
    walking.clear();
    state.power = 0;
    state.charging = true;
    say(t('Suelta espacio para tirar. Escape cancela.'));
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
  say(t('Presiona espacio con el aro cerrado. Escape cancela.'));
});

function pause(on) {
  const changed = paused !== on;
  paused = on;
  walking.clear();
  last = 0;
  if (on && drag) cancel();
  pinch = grab = tap = null;
  fingers.clear();
  for (const el of [canvas, $('prize')]) {
    for (const animation of el.getAnimations()) {
      if (on) animation.pause();
      else animation.play();
    }
  }
  for (const el of document.querySelectorAll('main, footer, header')) el.inert = on || browsing();
  if (!browsing() || changed) audio(!on && prefs.sound, false);
  if (!on && !browsing()) canvas.focus({ preventScroll: true });
}
$('pause').onpointerdown = e => e.preventDefault();
$('pause').onclick = rest;
function entry(id, icon, label) {
  $(id).innerHTML = ICONS[icon];
  add($(id), 'span', label);
}
/** The menu of the game being played, in pause while it is open. */
function rest() {
  if (!game) return; // still loading: there is no game to pause
  pause(true);
  $('playing').textContent = $('turn').textContent;
  entry('restart', 'reiniciar', lesson ? t('Reiniciar tutorial') : streak ? t('Reiniciar racha') : run ? t('Reiniciar reto') : game.solo ? t('Nueva moneda') : t('Reiniciar duelo'));
  entry('change', 'elegir', fixed() || streak ? t('Elegir reto') : game.solo ? t('Elegir lugar') : t('Otro duelo'));
  $('customize').hidden = lesson;
  $('rest').returnValue = '';
  $('rest').showModal();
}
function after() {
  $('after-title').textContent = game.solo ? t('¿Qué sigue?') : t`¡Ganó ${name(game.winner)}!`;
  $('final-score').hidden = game.solo;
  $('final-score').textContent = game.solo ? '' : t`Jugador 1: ${game.scores[0]} · ${name(2)}: ${game.scores[1]}`;
  pause(true);
  $('after-again').hidden = !game.solo;
  $('after-next').textContent = game.solo ? t('Nueva moneda') : t('Otra partida');
  $('after').returnValue = '';
  $('after').showModal();
}
$('after').onclose = () => {
  pause(false);
  ({ next: another, again: repeat, rest, home: () => leave() })[$('after').returnValue]?.();
};
/** Opens a page over the game, which stays in pause; its way out comes back to the menu. */
function browse(id) {
  const back = () => {
    dress();
    setGraffiti(prefs.murals);
    resize();
    rest();
    $(id).focus();
  };
  if (id === 'customize') ui.collection(back);
  else if (fixed() || streak) ui.levels(back);
  else ui.setup(!game.solo, back);
}
$('rest').onclose = () => {
  if ($('rest').open) return; // reopened before this event arrived
  const choice = $('rest').returnValue;
  if (choice === 'customize' || choice === 'change') return browse(choice);
  pause(false);
  ({ home: () => leave(), restart, adjust, help })[choice]?.();
};
function restart() {
  if (game.solo && !run && !streak && !lesson) return another();
  const again = () => enter(entered);
  // A challenge is short; a streak or a duel already under way is worth a question.
  if (streak ? streak.wins : !run && !lesson && !game.winner && game.scores.some(Boolean)) ask(t('¿Empezar de nuevo?'), t('Reiniciar'), again);
  else again();
}
document.addEventListener('keyup', e => {
  if (paused && !browsing() && e.key === ' ' && state.charging) cancel();
});
document.addEventListener('keydown', e => {
  const escape = e.key === 'Escape';
  if (!escape && e.key.toLowerCase() !== 'p' || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !game || browsing()) return;
  const open = document.querySelector('dialog[open]');
  if (open) {
    // The browser closes a dialog with Escape by itself; a key held down must not close what it has just opened.
    if (escape && e.repeat) e.preventDefault();
    else if (!escape && !e.repeat && open === $('rest')) open.close();
    return;
  }
  e.preventDefault(); // or this same Escape would close the menu it opens
  if (e.repeat) return;
  if (escape && throwing()) cancel();
  else rest();
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || browsing()) return;
  if (document.querySelector('dialog[open]')) pause(true);
  else rest();
});
function help() {
  $('guide').showModal();
  pause(true);
}
$('guide').onclose = () => { if (!document.hidden && !browsing()) pause(false); };
// What another tab wins or chooses is known here at once, so this one never saves it away.
function refreshPrefs() {
  Object.assign(prefs, load(), { mode: prefs.mode }); // each tab keeps the game it is playing
  showSound();
  audio(prefs.sound && !paused && !document.hidden);
  dress();
  if (editing) editing.sync();
  else setGraffiti(game && prefs.murals);
  for (const input of modes) input.checked = input.value === prefs.control;
  // In the middle of a throw the new control waits for the next one: see reset.
  if (!paused && !lesson && state.mode !== prefs.control && state.phase === 'aim' && !drag && !state.charging && state.focus === null) {
    state.mode = prefs.control;
    if (game?.solo) say(instruction());
  }
  if (browsing() && $('challenges')) ui.index();
  else ui.syncCollection();
}
function takeProgress(remote) {
  // A full store must not replace an in-memory record with an older save.
  if (!save(prefs)) return false;
  const before = JSON.stringify(load());
  if (!join(remote)) return false;
  if (JSON.stringify(load()) !== before) refreshPrefs();
}
function syncProgress() {
  ranking.retry();
  ranking.sync(() => winnings(prefs), takeProgress);
}
window.addEventListener('storage', refreshPrefs);
document.addEventListener('visibilitychange', syncProgress);
window.addEventListener('online', syncProgress);
syncProgress();

function showSound() {
  soundFace($('sound'), prefs.sound);
  $('vibration').textContent = prefs.vibrate ? t('Vibración activada') : t('Activar vibración');
}
showSound();
face($('exit'), 'inicio', t('Salir al inicio'));
$('exit').onpointerdown = e => e.preventDefault();
$('exit').onclick = () => leave();
face($('pause'), 'menu', t('Menú'));
add($('pause'), 'span', t('Menú'));
entry('home', 'inicio', t('Salir al inicio'));
let asked = false; // full screen left with its button or F, not with Escape
function fill() {
  asked = filled();
  toggleFill(() => $('install').showModal());
}
fillFace($('fullscreen'));
$('fullscreen').onclick = fill;
onFill(() => {
  for (const id of ['fullscreen', 'menu-fill']) if ($(id)) fillFace($(id));
  // In full screen the browser keeps Escape to leave it, and the game never hears the key: this does what the key would.
  if (!filled() && !asked && game && !browsing() && !document.querySelector('dialog[open]')) {
    if (throwing()) cancel();
    else rest();
  }
  asked = false;
  // The page is now above the menu, which was already open: open it again to bring it back to the front.
  if (!filled() || !$('rest').open) return;
  $('rest').close();
  $('rest').showModal();
  $('fullscreen').focus();
});
document.addEventListener('keydown', e => {
  if (e.target.id !== 'nickname' && e.key.toLowerCase() === 'f' && canFill && !document.querySelector('dialog[open]:not(#rest)') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) fill();
});
$('sound').onclick = toggleSound;
// Only offered where it can be felt: iPhones and computers do not vibrate from a page.
$('vibration').hidden = !navigator.vibrate || !touch.matches;
$('vibration').onclick = () => {
  prefs.vibrate = !prefs.vibrate;
  showSound();
  save(prefs);
  vibrate(28);
};
document.addEventListener('click', e => {
  if (prefs.sound && !paused && e.target.closest('button, .cards label')) sound('tap');
});
function toggleSound() {
  prefs.sound = !prefs.sound;
  showSound();
  audio(prefs.sound && !paused);
  save(prefs);
};
for (const type of ['pointerdown', 'keydown']) {
  document.addEventListener(type, () => { if (prefs.sound && !paused) audio(true); }, { once: true });
}
let wasPaused;
let onConfirm;
function ask(question, label, action) {
  wasPaused = paused;
  onConfirm = action;
  $('question').textContent = question;
  $('confirm').textContent = label;
  pause(true);
  $('leave').returnValue = '';
  $('leave').showModal();
}
/** Asks first when a game would be lost, then goes home and on to what was asked for. */
function leave(then = () => {}) {
  if (lesson) return skipLesson(), then();
  if (browsing() || game.winner || (game.solo && !streak && (!run || run.won !== null))) return home(), then();
  ask(t('¿Volver al inicio?'), t('Salir'), () => { home(); then(); });
}
$('leave').onclose = () => {
  if ($('leave').returnValue === 'leave') onConfirm();
  else pause(wasPaused || document.hidden);
};
// These keep the focus on the yard: losing it cancels a throw that is ready.
for (const id of ['in', 'out']) $(id).onmousedown = (e) => e.preventDefault();
$('steps').onclick = () => {
  streak = takeSteps(streak);
  showBoard();
  say(instruction());
  canvas.focus();
};
function repeat() { reset(false); canvas.focus(); }
function another() { tip = ''; start(); canvas.focus(); }
$('again').onclick = repeat;
$('next').onclick = another;
for (const input of modes) {
  input.checked = input.value === prefs.control;
  // After a tap the keys go back to the yard; with the keyboard the choice keeps the focus.
  input.addEventListener('click', (e) => { if (e.detail) canvas.focus({ preventScroll: true }); });
  input.addEventListener('change', () => {
    prefs.control = state.mode = input.value;
    save(prefs);
    if (state.phase === 'aim' || (game?.solo && state.phase === 'done' && !state.hold)) reset(false);
  });
}

// --- Tuning ----------------------------------------------------------------
const num = (v, digits) => v.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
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
function adjust() {
  walking.clear();
  $('settings').showModal();
}
$('settings').onclose = () => { if (paused && !document.hidden) pause(false); };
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
const BAR = 76; // far edge of the power bar
function drawFocus() {
  const on = state.focus !== null;
  $('focus').hidden = !on;
  if (!on) return;
  const open = focusOpen(state.focus);
  const { clientWidth: w, clientHeight: h } = court;
  const r = court.getBoundingClientRect();
  const edge = RING.open + 4;
  // Around the wall point, where the eyes are: beside the power bar and always above the finger.
  const onRight = $('power').classList.contains('right');
  point.set(mark.x, mark.y, 0).project(camera);
  const x = clamp((1 + point.x) * w / 2, edge + (onRight ? 0 : BAR), w - edge - (onRight ? BAR : 0));
  const lowest = drag ? drag.now - r.top - edge - 28 : h - edge;
  const y = clamp((1 - point.y) * h / 2, edge, Math.max(edge, lowest));
  $('focus').style.transform = `translate(${x}px, ${y}px)`;
  $('focus').classList.toggle('steady', launch(open, () => 0).steady);
  $('ring').style.transform = `scale(${(RING.closed + open * (RING.open - RING.closed)) / RING.open})`;
}

// Stays up during the flight, so the strength just used can be read.
function drawPower() {
  const on = (state.phase === 'aim' && (state.power > 0 || state.charging || drag?.kind === 'pull')) || state.phase === 'fly';
  document.body.classList.toggle('pulling', on && state.phase === 'aim' && !bot);
  $('power').hidden = !on;
  if (!on) return;
  // Changes sides only when the finger comes close.
  if (drag?.kind === 'pull') {
    const r = court.getBoundingClientRect();
    const reach = BAR + 68; // room for the whole hand
    if (drag.x - r.left < reach) $('power').classList.add('right');
    else if (r.right - drag.x < reach) $('power').classList.remove('right');
  }
  $('fill').style.clipPath = `inset(${(1 - state.power) * 100}% 0 0)`;
  const text = `${Math.round(state.power * 100)} %`;
  if ($('percent').textContent !== text) $('percent').textContent = text;
}

// The dots of the throw keep the same distance on the screen: far away, even steps in metres would pile up.
const dotGap = () => clamp(court.clientHeight * 0.019, 12, 24);
const dots = [];
function dotPath(at) {
  const { position, color } = arc.geometry.attributes;
  const gap = dotGap();
  const spot = t => {
    const p = at(t);
    point.set(p.x, p.y, p.z).project(camera);
    return { p, x: point.x * court.clientWidth / 2, y: point.y * court.clientHeight / 2 };
  };
  const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) >= gap;
  const last = spot(1); // where it hits the wall is always shown
  dots.length = 0;
  let previous = spot(0);
  for (let i = 1; i < 160 && dots.length < position.count - 1; i++) {
    const next = spot(i / 160);
    // Going up and coming down can cross the same place: one dot is enough there.
    if (far(next, previous) && far(next, last) && dots.every(dot => far(next, dot))) dots.push(previous = next);
  }
  dots.push(last);
  dots.forEach(({ p }, i) => {
    position.setXYZ(i, p.x, p.y, p.z);
    color.setW(i, i === dots.length - 1 ? 1 : 0.9 - 0.45 * i / dots.length);
  });
  position.needsUpdate = color.needsUpdate = true;
  arc.geometry.setDrawRange(0, dots.length);
}

function clearEffects() {
  showTrail(null);
  $('hint').hidden = true;
  $('toast').textContent = '';
  passing = false;
  toastTime = 0;
  for (const el of [canvas, $('prize')]) for (const a of el.getAnimations()) a.cancel();
  updateEffects(1, true);
}

const vibrate = (ms) => { if (prefs.vibrate) navigator.vibrate?.(ms); };
function cheer() {
  const p = table.rival.now.p;
  celebrate(p, !!game.winner || !!run?.won || table.shot.touch);
  if (!bot) vibrate(28);
  if (calm.matches) return;
  const r = court.getBoundingClientRect();
  point.copy(p).project(camera);
  const x = r.left + (1 + point.x) * r.width / 2;
  const y = r.top + (1 - point.y) * r.height / 2;
  flyCoin(state.shooter === 1 ? rival?.coin ?? 'cuarta' : prefs.coin, x, y);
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
function hit(speed) {
  clash(point.addVectors(table.coin.now.p, table.rival.now.p).multiplyScalar(0.5), calm.matches);
  vibrate(18);
  if (prefs.sound) sound('touch', speed, heard());
}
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
  if (!touch && table.shot.touch) hit(speed);
  if (v.y < -0.15 && table.coin.body.linvel().y >= 0 && table.coin.now.p.y < 0.02) puff(table.coin.now.p, 'floor', -v.y);
  if (prefs.sound && table.shot.wall && wall && table.coin.now.p.y < 0.02) {
    const knock = jolt(v, w, table.coin.body);
    if (knock > 0.12) sound('floor', knock, heard());
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  if (editing) return editing.draw();
  // Time spent paused or in the background is discarded, never simulated.
  if (paused) return;
  const dt = !last ? 0 : Math.min((now - last) / 1000, 0.1);
  last = now;

  if (state.phase === 'home') {
    camera.lookAt(look);
    updateEffects(dt, calm.matches);
    paintCourt();
    return;
  }
  if (browsing()) {
    camera.lookAt(look);
    paintCourt();
    return;
  }
  if (toastTime && !(toastTime = Math.max(0, toastTime - dt))) $('toast').textContent = '';
  returnView(dt);
  if (state.phase === 'aim') obstacleClock += dt;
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
    // The bounce is always seen; what is skipped is the wait after it.
    if (state.skip && (table.shot.wall || table.shot.invalid)) {
      // A few milliseconds per frame: a slow phone speeds the coin up instead of freezing.
      const end = performance.now() + 8;
      const { touch } = table.shot;
      finish(table, () => performance.now() > end);
      if (!touch && table.shot.touch) hit(2);
      debt = 0;
    } else debt += playback(dt);
    while (debt >= 1 / table.hz) {
      step();
      debt -= 1 / table.hz;
    }
    updateResult();
  } else debt = 0;
  if (rulerTime && (rulerTime = Math.max(0, rulerTime - dt)) === 0) $('ruler').hidden = true;
  if (state.hold && (state.hold = Math.max(0, state.hold - dt)) === 0) nextTurn();

  const k = state.phase === 'fly' ? debt * table.hz : 1;
  const elapsed = state.phase === 'fly' ? Math.max(0, table.shot.time + (k - 1) / table.hz) : 0;
  rollObstacles(obstacleClock + elapsed);
  const player = table.coin ? state.shooter : game.turn;
  const [moving, target] = player === 1 ? [mine, theirs] : [theirs, mine];
  moving.visible = true;
  moving.scale.setScalar(1);
  if (table.coin) {
    place(moving, table.coin, k);
    const t = clamp(table.shot.time / RELEASE_S, 0, 1);
    if (t < 1) moving.position.lerpVectors(hand, point.copy(moving.position), t * t * (3 - 2 * t));
  }
  const tracing = state.phase === 'fly' && player === 1 && !calm.matches && !state.skip &&
    !table.shot.wall && !table.shot.stopped && !table.shot.invalid;
  target.visible = cuartaRing.visible = Boolean(table.rival);
  if (table.rival) {
    place(target, table.rival, k);
    magnify(target, state.phase === 'aim', court.clientHeight, calm.matches ? 1 : 1 - Math.exp(-dt * 9));
    cuartaRing.position.set(target.position.x, 0.0015, target.position.z);
  }

  const aiming = state.phase === 'aim';
  feet.visible = aiming;
  showSteps(!fixed() && !bot, !game.spot, throwing() && drag?.kind !== 'feet', calm.matches);
  // It goes away as soon as the throw begins: from there on the eyes are on the aim.
  pointer.visible = aiming && Boolean(table.rival) && (!throwing() || ['feet', 'mark'].includes(drag?.kind));
  if (pointer.visible) {
    pointer.position.set(target.position.x, 0, target.position.z);
    cuartaRing.visible = false; // one circle at a time
  }
  feet.position.x = setup.from.x;
  feet.position.z = setup.from.z;
  const swiping = drag?.kind === 'swipe';
  markRing.visible = aiming && (!!bot || state.mode === 'aim' || swiping || state.charging || document.activeElement === canvas);
  markRing.position.set(mark.x, mark.y, 0.003);
  // The tutorial teaches one gesture, and a swipe chooses its own point: no arrows there.
  showAim(aiming && !bot && !lesson && state.mode === 'aim' && (!throwing() || drag?.kind === 'mark'), mark, calm.matches);
  arc.visible = aiming && (state.power > 0 || tuning() || swiping || drag?.kind === 'pull');
  if (arc.visible) {
    // Without a chosen strength yet, preview a medium throw.
    const vel = velocity(state.power || 0.5);
    const end = (setup.from.z - COIN.radius) / -vel.z;
    dotPath(t => arcPoint(vel, end * t, setup.from));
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
  showTrail(tracing && prefs.trail, dt, court.clientHeight);
  updateEffects(dt, calm.matches);
  paintCourt();

}

let arrived = false;
try {
  await initPhysics();
  arrived = true;
  rivalShot(Math.random); // compiles the physics now: on a slow phone it would freeze the first throw
  renderer = buildScene(canvas);
  prepareTrails(renderer);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  observer.observe(court);
  $('pause').disabled = $('exit').disabled = false;
  home();
  invitation();
  $('loading').remove();
  window.addEventListener('hashchange', invitation);
  requestAnimationFrame((now) => {
    last = now;
    frame(now);
  });
} catch (error) {
  console.error(error);
  $('loading').className = 'failed';
  $('loading-text').textContent = arrived ? t('No se pudo abrir el juego. Este navegador necesita WebGL 2.')
    : t('No se pudo descargar el juego. Revisa tu conexión y recarga la página.');
}
