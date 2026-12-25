import { COIN } from './shot.js';

// Every sound is synthesised: no files. A hit is a dry knock plus the ringing modes of the coin.
// A US quarter rings from about 9.2 kHz (LLNL); scaled to our coin by thickness / radius squared: 8.2 kHz.
const COINS = [7800, 8500]; // copper and silver, a little apart so each player is recognisable
// Free round plate: ratio to the first mode, loudness, seconds to fade.
const MODES = [[1, 1, 0.22], [1.73, 0.6, 0.13], [2.33, 0.35, 0.08]];
const CLINK = [[0.31, 0.07, 0.5], [0.46, 0.06, 0.65], [0.68, 0.045, 0.45]]; // ratio, loudness, seconds
const MARIMBA = [[1, 1, 0.9], [4, 0.28, 0.22], [10, 0.07, 0.07]]; // tuned bars: 1 : 4 : 10
const TUNES = {
  tap: [[0, 660]],
  stars: [[0, 988], [0.14, 1175], [0.28, 1568]],
  award: [[0.35, 1175], [0.48, 1568], [0.62, 1976]],
  win: [[0, 784], [0.11, 988], [0.22, 1175]],
  touchWin: [[0, 784], [0.1, 988], [0.2, 1175], [0.3, 1568]],
  match: [[0, 784], [0.13, 988], [0.26, 1175], [0.39, 988], [0.52, 1175], [0.65, 1568], [0.65, 988], [0.86, 1568], [0.86, 1175]],
};

let context;
let output;
const masters = new WeakMap();
let last = 0;

/** Mixer with a short patio echo. Exported so the sounds can be rendered and measured offline. */
export function mixer(ctx) {
  const input = ctx.createGain();
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -14;
  limit.ratio.value = 6;
  limit.attack.value = 0.002;
  limit.release.value = 0.12;
  const seconds = 0.5;
  const tail = ctx.createBuffer(2, seconds * ctx.sampleRate, ctx.sampleRate);
  for (const side of [0, 1]) {
    const data = tail.getChannelData(side);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp((-i / data.length) * 9);
  }
  const echo = ctx.createConvolver();
  echo.buffer = tail;
  const soft = ctx.createBiquadFilter();
  soft.type = 'lowpass';
  soft.frequency.value = 4200;
  const wet = ctx.createGain();
  wet.gain.value = 0.22;
  input.connect(limit);
  input.connect(echo).connect(soft).connect(wet).connect(limit);
  // Only soften peaks above 0.8, including simultaneous impacts.
  const master = ctx.createWaveShaper();
  master.curve = Float32Array.from({ length: 2049 }, (_, i) => {
    const x = i / 1024 - 1;
    return Math.abs(x) <= 0.8 ? x : Math.sign(x) * (0.8 + 0.14 * Math.tanh((Math.abs(x) - 0.8) / 0.14));
  });
  limit.connect(master).connect(ctx.destination);
  masters.set(input, master);
  return input;
}

function tone(ctx, out, hz, level, fade, start) {
  if (hz > ctx.sampleRate * 0.45) return;
  const wave = ctx.createOscillator();
  const gain = ctx.createGain();
  wave.frequency.value = hz;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), start + 0.0015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.0015 + fade);
  wave.connect(gain).connect(out);
  wave.start(start);
  wave.stop(start + fade + 0.02);
}

function knock(ctx, out, hz, width, level, fade, start) {
  const length = Math.ceil(fade * ctx.sampleRate);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp((-i / length) * 6);
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = hz;
  band.Q.value = width;
  const gain = ctx.createGain();
  gain.gain.value = level;
  noise.connect(band).connect(gain).connect(out);
  noise.start(start);
}

// ring: 0 choked by the surface, 1 free in the air.
function coin(ctx, out, base, force, ring, start) {
  for (const [ratio, loud, fade] of MODES) {
    // Where the rim is struck changes the mix, and a harder hit is brighter.
    const level = 0.075 * loud * force * (0.6 + Math.random() * 0.4) * (ratio > 1 ? 0.35 + 0.65 * force : 1);
    // Real coins are not perfectly round: each mode splits in two and shimmers.
    tone(ctx, out, base * ratio * 0.998, level, fade * ring, start);
    tone(ctx, out, base * ratio * 1.003, level * 0.7, fade * ring * 0.8, start);
  }
}

/** kind: wall, floor, touch, win, touchWin, match, award or stars. speed in m/s; player 1 or 2; pan -1 to 1. */
export function play(ctx, out, kind, speed, { player = 1, pan = 0 } = {}, start = ctx.currentTime) {
  if (TUNES[kind]) {
    if (kind === 'tap') {
      const quiet = ctx.createGain();
      quiet.gain.value = 0.25;
      quiet.connect(out);
      out = quiet;
    }
    for (const [at, hz] of TUNES[kind]) {
      for (const [ratio, loud, fade] of MARIMBA) tone(ctx, out, hz * ratio, 0.2 * loud, fade * (kind === 'match' ? 1.2 : 1), start + at);
      knock(ctx, out, 900, 0.8, 0.05, 0.02, start + at); // the mallet
    }
    return;
  }
  const side = ctx.createStereoPanner?.() ?? out;
  if (side !== out) {
    side.pan.value = pan;
    side.connect(out);
  }
  const base = COINS[player - 1];
  const force = Math.min(1, (speed / 7) ** 0.75);
  if (kind === 'wall') {
    tone(ctx, side, 170, 0.32 * force, 0.07, start);
    knock(ctx, side, 1300, 0.5, 2.2 * force, 0.045, start);
    knock(ctx, side, 3600, 0.7, 1.3 * force, 0.016, start);
    coin(ctx, side, base, force * 0.7, 0.8, start);
  } else if (kind === 'floor') {
    knock(ctx, side, 2600, 0.6, 2 * force, 0.022, start);
    knock(ctx, side, 5200, 0.8, 1.2 * force, 0.01, start);
    if (speed > 1) tone(ctx, side, 240, 0.14 * force, 0.04, start);
    coin(ctx, side, base, force, 0.25 + 0.75 * Math.min(1, speed / 3), start);
  } else {
    // The sound to look forward to: brighter, longer and never faint.
    const clear = Math.max(0.7, force);
    tone(ctx, side, 620, 0.16 * clear, 0.05, start); // the weight of the blow
    // Two coins never part cleanly: they chatter, each time softer.
    for (const [at, level] of [[0, 1], [0.052, 0.5], [0.088, 0.25]]) {
      knock(ctx, side, 4200, 0.7, 2.6 * clear * level, 0.012, start + at);
      for (const hz of COINS) {
        // A phone speaker loses the real 8 kHz ring: these lower partials carry it.
        for (const [ratio, loud, fade] of CLINK) tone(ctx, side, hz * ratio, loud * clear * level, fade, start + at);
        coin(ctx, side, hz, clear * 1.5 * level, 2.2, start + at);
      }
    }
  }
}

/** How hard the coin was knocked in one step, from the change in its motion: a wobbling coin rattles by itself. */
export function jolt(v, w, body) {
  const a = body.linvel();
  const b = body.angvel();
  return Math.max(Math.abs(a.y - v.y), 0.5 * COIN.radius * Math.hypot(b.x - w.x, b.z - w.z));
}

let yard, bed, pauseTimer;
function stopBed() {
  if (!bed) return;
  const { bus, base, timer } = bed;
  clearTimeout(timer);
  const t = context.currentTime;
  const level = bus.gain.value;
  bus.gain.cancelScheduledValues(t);
  bus.gain.setValueAtTime(level, t);
  bus.gain.setTargetAtTime(0, t, 0.04);
  base.stop(t + 0.25);
  bed = null;
}

export function ambience(place) {
  yard = place;
  if (!output || bed?.place === place) return;
  stopBed();
  const ctx = context;
  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.gain.setTargetAtTime(1, ctx.currentTime, 0.3);
  bus.connect(output);
  const hum = place === 'pulperia', sea = place === 'playa';
  const base = hum ? ctx.createOscillator() : ctx.createBufferSource();
  const volume = ctx.createGain();
  const church = place === 'iglesia';
  volume.gain.value = church ? 0.03 : hum ? 0.007 : place === 'estacion' ? 0.13 : 0.065;
  volume.connect(bus);
  if (hum) {
    base.frequency.value = 119;
    base.connect(volume);
  } else {
    const wind = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = wind.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    base.buffer = wind;
    base.loop = true;
    const breeze = ctx.createBiquadFilter();
    breeze.frequency.value = sea ? 620 : place === 'estacion' ? 480 : 300;
    base.connect(breeze).connect(volume);
  }
  base.start();
  bed = { place, bus, base };
  let calls = 0;
  function call() {
    const t = ctx.currentTime;
    if (church) {
      // One distant bell, with its upper partials fading first.
      for (const [i, hz] of [327, 655, 891, 1382].entries()) tone(ctx, bus, hz, 0.005 / (1 + i), 3.6 / (1 + i), t);
    } else if (hum) {
      for (let i = 0; i < 5; i++) tone(ctx, bus, 3900, 0.003, 0.05, t + i * 0.06);
    } else if (place === 'estacion') {
      for (const hz of [294, 370]) tone(ctx, bus, hz, 0.009, 2.4, t);
    } else if (sea) {
      // A wave comes in and draws back; now and then a gull.
      volume.gain.setTargetAtTime(0.15, t, 0.9);
      volume.gain.setTargetAtTime(0.05, t + 2.6, 1.3);
      if (++calls % 3 === 0) for (const [i, hz] of [1500, 1320, 1180].entries()) tone(ctx, bus, hz, 0.006, 0.24, t + 1 + i * 0.26);
    } else if (place === 'escuela' && ++calls % 4 === 0) {
      for (const dt of [0, 0.55]) tone(ctx, bus, 880, 0.011, 1.4, t + dt);
    } else {
      const hz = 1800 + 800 * Math.random();
      for (const [i, ratio] of [1, 1.22, 1.12].entries()) tone(ctx, bus, hz * ratio, 0.006, 0.16, t + i * 0.14);
    }
    bed.timer = setTimeout(call, (church ? 24000 : place === 'estacion' ? 34000 : hum ? 2300 : 6000) * (1 + Math.random()));
  }
  bed.timer = setTimeout(call, place === 'estacion' ? 17000 : 2400);
}

export function audio(enabled, discard = true) {
  clearTimeout(pauseTimer);
  if (!enabled) stopBed();
  if (!enabled && !discard && output) {
    output.gain.setTargetAtTime(0, context.currentTime, 0.012);
    pauseTimer = setTimeout(() => context.suspend().catch(() => {}), 65);
    return;
  }
  if (!enabled && discard && output) {
    masters.get(output).disconnect();
    output = null;
    last = 0;
  }
  if (!enabled) return context?.suspend().catch(() => {});
  if (!window.AudioContext) return;
  if (!context) {
    context = new AudioContext({ latencyHint: 'interactive' });
  }
  output ??= mixer(context);
  output.gain.setTargetAtTime(1, context.currentTime, 0.012);
  if (yard) ambience(yard);
  context.resume().catch(() => {});
}

export function sound(kind, speed, options) {
  if (!output || context?.state !== 'running') return;
  // A settling coin rattles faster than the ear can follow.
  if (kind === 'floor' && context.currentTime - last < 0.016) return;
  if (kind === 'floor') last = context.currentTime;
  play(context, output, kind, speed, options);
}
