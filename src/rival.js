import { t } from './i18n.js';
import { aimedVelocity, clamp, FROM, judge, MARK, SIDE } from './shot.js';
import { createTable } from './physics.js';

// Each one plays with the coin won by beating them, their own footprints and no trail.
export const RIVALS = [
  { id: 'beto', name: 'Beto', text: t('El vecino que apenas empieza.'), error: 0.28, coin: 'cafe', footprint: 'elefante' },
  { id: 'memo', name: 'Don Memo', text: t('El pulpero practica todas las tardes.'), error: 0.16, coin: 'marimba', footprint: 'momia' },
  { id: 'luz', name: 'Abuela Luz', text: t('La campeona del barrio.'), error: 0.08, coin: 'orquidea', footprint: 'zuecos' },
];

function* simulate({ from, mark, power }, options) {
  const table = createTable(options.target, options);
  try {
    table.throwCoin(aimedVelocity(mark, power, from), from);
    while (!table.shot.done) {
      for (let i = 0; i < 32 && !table.shot.done; i++) table.step();
      yield;
    }
    return { kind: judge(table.shot), gap: table.shot.gap, p: table.coin.now.p };
  } finally {
    table.free();
  }
}

export function* planShot(rival, options, random = Math.random) {
  const { target, spot } = options;
  const x = target?.p.x ?? (random() < 0.5 ? -1 : 1);
  const from = { ...FROM, x: clamp(x, -SIDE, SIDE), z: spot?.z ?? 3 };
  const vary = size => size * (2 * random() - 1);
  const aim = (x, y, power) => ({
    from, power: clamp(power, 0.01, 1),
    mark: { x: clamp(x, -MARK.x, MARK.x), y: clamp(y, MARK.minY, MARK.maxY) },
  });
  let best;
  let score = -Infinity;
  for (let i = 0; i < 7; i++) {
    const move = aim(x, 0.1 + random() * (target ? Math.min(1.9, target.p.z) : 1.4), random());
    const { kind, gap, p } = yield* simulate(move, options);
    if (kind === 'repeat' || kind === 'left' || kind === 'timeout') continue;
    const value = target ? (kind === 'touch' ? 1 : -gap) : p.z + Math.abs(p.x);
    if (value > score) {
      score = value;
      best = move;
    }
  }
  best ??= aim(x, 0.4, 0.25);
  const { mark, power } = best;
  const error = rival.error;
  // The hand trembles after deciding, and what comes out stays: a rival fails like anyone.
  return aim(mark.x + vary(error), mark.y + vary(error), power + vary(error));
}
