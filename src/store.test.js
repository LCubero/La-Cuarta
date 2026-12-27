import { test, expect } from 'vitest';
import { giveWay, load, save, winnings, join } from './store.js';
import { LEVELS } from './levels.js';
import { AWARDS } from './awards.js';
import { FRESH, saveOrder } from './shop.js';

const defaults = {
  owned: [], seen: [], styled: 0, trail: null, footprint: null, murals: {},
  coin: 'cuarta', tutorial: false, streak: 0, daily: { last: null, stars: 0, streak: 0, best: 0 },
  mode: 'practice', control: 'aim', sound: false, vibrate: true, best: 0, progress: {}, awards: [], counts: { throws: 0, wins: 0, touches: 0, duels: 0 }, rival: null };
test.each([null, '{', 'null', '[]', '{"mode":2,"sound":"true","control":0,"best":3.5}'])('safe defaults for %s', raw => {
  expect(load({ getItem: () => raw })).toEqual(defaults);
});
test('blocked access does not prevent play', () => {
  const deny = () => { throw Error(); };
  expect(load({ getItem: deny })).toEqual(defaults);
  expect(() => save(defaults, { setItem: deny })).not.toThrow();
});
test('unknown fields are discarded', () => {
  let raw;
  const settings = { ...defaults, mode: 'duel', control: 'flick', sound: true, vibrate: false, best: 12 };
  save({ ...settings, other: true }, { setItem: (_, value) => { raw = value; } });
  expect(JSON.parse(raw)).toEqual(settings);
  expect(load({ getItem: () => raw })).toEqual(settings);
});
test('a negative record is ignored', () => {
  expect(load({ getItem: () => '{"best":-2}' }).best).toBe(0);
});

test('saves new records and an earned coin', () => {
  const data = { ...defaults, coin: 'cafe', awards: ['beto'], tutorial: true, streak: 9,
    daily: { last: '2028-02-29', stars: 2, streak: 1, best: 4 } };
  let raw;
  save(data, { setItem: (_, value) => { raw = value; } });
  expect(load({ getItem: () => raw })).toEqual(data);
});

test.each([['2027-02-29', 1, 1], ['2026-01-01', 4, 1], ['2026-01-01', 3, -1]])(
  'rejects invalid daily %s, locked coin and malformed records', (last, stars, streak) => {
    const data = { coin: 'cafe', tutorial: 1, streak: 1.5, daily: { last, stars, streak } };
    expect(load({ getItem: () => JSON.stringify(data) })).toEqual(defaults);
  },
);

test('old records survive', () => {
  expect(load({ getItem: () => '{"best":13}' })).toEqual({ ...defaults, best: 13 });
});
test('filters corrupt progress, counts and ids', () => {
  const raw = JSON.stringify({ progress: { unknown: 2, 'barrio-1': 4 }, awards: ['first','first',0], counts: { throws: -1, wins: 3.5 }, rival: 'unknown' });
  expect(load({ getItem: () => raw })).toEqual({ ...defaults, awards: ['first'] });
});

test('saves earned stars, trophies, counts and the selected opponent', () => {
  const settings = { ...defaults, tutorial: true, progress: { 'barrio-1': 3 }, awards: ['first'], counts: { throws: 8, wins: 1, touches: 1, duels: 0 }, rival: 'luz' };
  let raw;
  save(settings, { setItem: (_, value) => { raw = value; } });
  expect(load({ getItem: () => raw })).toEqual(settings);
});

test('another tab never loses what was won here', () => {
  let raw = null;
  const storage = { getItem: () => raw, setItem: (_, value) => { raw = value; } };
  const other = load(storage);
  const here = load(storage);
  Object.assign(here, { progress: { 'barrio-1': 3 }, awards: ['first'], counts: { throws: 5, wins: 2 }, best: 7, streak: 6,
    daily: { last: '2026-12-22', stars: 2, streak: 3, best: 3 }, tutorial: true });
  save(here, storage);
  other.sound = true;
  save(other, storage);
  expect(load(storage)).toMatchObject({ sound: true, progress: { 'barrio-1': 3 }, awards: ['first'], counts: { throws: 5, wins: 2 },
    best: 7, streak: 6, daily: { last: '2026-12-22', stars: 2, streak: 3, best: 3 }, tutorial: true });
  expect(other.progress).toEqual({ 'barrio-1': 3 });
});

test('the later day wins, and the better stars of the same day', () => {
  let raw = JSON.stringify({ daily: { last: '2026-12-22', stars: 3, streak: 2, best: 5 } });
  const storage = { getItem: () => raw, setItem: (_, value) => { raw = value; } };
  save({ ...load(storage), daily: { last: '2026-12-22', stars: 1, streak: 2, best: 2 } }, storage);
  expect(load(storage).daily).toEqual({ last: '2026-12-22', stars: 3, streak: 2, best: 5 });
  save({ ...load(storage), daily: { last: '2026-12-23', stars: 1, streak: 3, best: 5 } }, storage);
  expect(load(storage).daily.last).toBe('2026-12-23');
});

test('whoever has already won a coin does not need the tutorial', () => {
  expect(load({ getItem: () => '{"counts":{"throws":9,"wins":1}}' }).tutorial).toBe(true);
  expect(load({ getItem: () => '{"counts":{"throws":9,"wins":0}}' }).tutorial).toBe(false);
});

test('round trips purchases and selections, filtering invalid and duplicate ids', () => {
  let raw;
  const storage = { setItem: (_, v) => { raw = v; }, getItem: () => raw };
  const data = { coin: 'luna', trail: 'hielo', murals: { olas: { x: 0, y: 1, size: 0.85 } } };
  save({ ...defaults, ...data, owned: ['luna', 'hielo', 'olas', 'fake', 'olas'] }, storage);
  expect(load(storage)).toEqual({ ...defaults, ...data, owned: ['luna', 'hielo', 'olas'], styled: expect.any(Number) });
});

test.each(['trail', 'graffiti'])('rejects unowned or wrong category %s', key => {
  for (const id of ['luna', key === 'trail' ? 'hielo' : 'olas']) {
    const raw = JSON.stringify({ owned: ['luna'], [key]: id, coin: 'pez' });
    expect(load({ getItem: () => raw })).toEqual({ ...defaults, owned: ['luna'] });
  }
});

test('tabs keep both purchases even if combined cost exceeds earnings', () => {
  let raw = '{"progress":{"barrio-1":3,"barrio-2":3}}';
  const storage = { getItem: () => raw, setItem: (_, v) => { raw = v; } };
  const a = load(storage), b = load(storage);
  save({ ...a, owned: ['luna'] }, storage);
  save({ ...b, owned: ['hielo'] }, storage);
  expect(load(storage).owned).toEqual(['luna', 'hielo']);
});

test('touches and duels start at zero in an old save, stay possible and never shrink', () => {
  const read = (counts) => load({ getItem: () => JSON.stringify({ counts }) }).counts;
  expect(read({ throws: 9, wins: 4 })).toEqual({ throws: 9, wins: 4, touches: 0, duels: 0 });
  expect(read({ throws: 9, wins: 4, touches: 7, duels: -1 })).toEqual({ throws: 9, wins: 4, touches: 4, duels: 0 });
  let raw = JSON.stringify({ counts: { throws: 9, wins: 4, touches: 3, duels: 2 } });
  const storage = { getItem: () => raw, setItem: (_, value) => { raw = value; } };
  save({ ...load(storage), counts: { throws: 10, wins: 5, touches: 1, duels: 1 } }, storage);
  expect(load(storage).counts).toEqual({ throws: 10, wins: 5, touches: 3, duels: 2 });
});

test('only owned valid murals survive', () => {
  const good = { x: 0, y: 1, size: 0.85 };
  for (const bad of [{ x: 3 }, { y: -1 }, { size: 42 }, { x: null }, { y: '1' }]) {
    const raw = JSON.stringify({ owned: ['olas', 'alas', 'luna'], murals: {
      olas: good, alas: { ...good, ...bad }, brote: good, luna: good,
    } });
    expect(load({ getItem: () => raw }).murals).toEqual({ olas: good });
  }
});

test('rejects non-finite coordinates even when a JSON exponent overflows', () => {
  const raw = '{"owned":["alas"],"murals":{"alas":{"x":1e999,"y":1,"size":0.85}}}';
  expect(load({ getItem: () => raw }).murals).toEqual({});
});

test('legacy mural migrates once and removal wins over the other tab', () => {
  let raw = JSON.stringify({ owned: ['alas', 'olas'], graffiti: 'alas' });
  const storage = { getItem: () => raw, setItem: (_, v) => { raw = v; } };
  const a = load(storage);
  expect(a.murals.alas).toBeDefined();
  a.murals.olas = { x: 1, y: 1, size: 0.85 };
  save(a, storage);
  expect(load(storage).murals).toEqual(a.murals);
  const b = load(storage);
  save(a, storage);
  delete b.murals.alas;
  save(b, storage);
  expect(load(storage).murals).toEqual({ olas: a.murals.olas });
  expect(JSON.parse(raw)).not.toHaveProperty('graffiti');
});

test('another tab keeps new rewards but does not union deleted mural slots', () => {
  const spot = { x: 0, y: 1, size: 0.85 };
  let raw = JSON.stringify({ owned: ['olas'], murals: { olas: spot, 'olas:2': spot, 'olas:3': spot } });
  const storage = { getItem: () => raw, setItem: (_, value) => { raw = value; } };
  const a = load(storage), b = load(storage);
  a.awards.push('first');
  a.owned.push('arena');
  save(a, storage);
  delete b.murals['olas:2'];
  b.murals['olas:3'].x = 1;
  save(b, storage);
  expect(load(storage)).toMatchObject({ owned: ['arena', 'olas'], awards: ['first'] });
  expect(load(storage).murals).toEqual({ olas: spot, 'olas:3': { ...spot, x: 1 } });
});

test('legacy chalk feet, only bought footprints override them', () => {
  const read = data => load({ getItem: () => JSON.stringify(data) });
  expect(read({ owned: ['olas'] }).footprint).toBeNull();
  expect(read({ footprint: 'arena' }).footprint).toBeNull();
  expect(read({ owned: ['arena'], footprint: 'arena' }).footprint).toBe('arena');
});

test('both directions combine winnings without changing the sound or the control', () => {
  const id = LEVELS[0].id;
  const a = { sound: true, control: 'flick', best: 7, progress: { [id]: 1 }, awards: ['beto'] };
  const b = { streak: 5, progress: { [id]: 3 }, owned: [saveOrder[0].id], tutorial: true };
  for (const [local, remote] of [[a,b], [b,a]]) {
    let raw = JSON.stringify(local);
    const storage = { getItem: () => raw, setItem: (_, v) => { raw = v; } };
    join(remote, storage);
    join({ owned: {}, awards: [null], best: -2, daily: {}, progress: { [id]: 99 } }, storage);
    expect(load(storage)).toEqual({ ...defaults, ...local, ...b, best: 7, awards: ['beto'] });
  }
});

test('everything won and a full wall fit in the save request, without device preferences', () => {
  const wall = Object.fromEntries(['chorreador', 'perezoso', 'yiguirro'].flatMap(id => ['', ':2', ':3', ':4'].map(n =>
    [id + n, { x: -1.2345678901234567, y: 1.2345678901234567, size: 0.8512345678901234, turn: 359 }])));
  const save = winnings({ ...defaults, coin: 'provincias', trail: 'centellas', footprint: 'astronauta', murals: wall, styled: Date.now(), progress: Object.fromEntries(LEVELS.map(l => [l.id, 3])),
    awards: AWARDS.map(a => a.id), owned: saveOrder.map(i => i.id), tutorial: true,
    counts: { throws: 999999, wins: 999999, touches: 999999, duels: 999999 },
    daily: { last: '2028-02-29', stars: 3, streak: 999, best: 999 }, best: 999999, streak: 999999 });
  expect(Object.keys(save).sort()).toEqual(['awards','best','coin','counts','daily','footprint','murals','owned','progress','seen','streak','styled','trail','tutorial']);
  expect(new TextEncoder().encode(JSON.stringify({ save })).length).toBeLessThanOrEqual(8192);
});

test('what was seen is remembered, joins between devices and forgets what is no longer new', () => {
  const box = new Map();
  const storage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
  expect(load(storage).seen).toEqual([]);
  save({ ...load(storage), seen: ['old', FRESH[0]] }, storage);
  expect(load(storage).seen).toEqual([FRESH[0]]);
  save({ ...load(storage), seen: [] }, storage); // another tab that had not seen it
  expect(load(storage).seen).toEqual([FRESH[0]]);
  const other = new Map();
  const phone = { getItem: k => other.get(k) ?? null, setItem: (k, v) => other.set(k, v) };
  join(JSON.parse(JSON.stringify(winnings(load(storage)))), phone);
  expect(load(phone).seen).toEqual([FRESH[0]]);
});

function device(value) {
  const box = new Map(value ? [['la-cuarta', JSON.stringify(value)]] : []);
  return { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
}
const sent = storage => JSON.parse(JSON.stringify(winnings(load(storage))));
const look = storage => { const { coin, trail, footprint, murals } = load(storage); return { coin, trail, footprint, murals }; };
const owned = ['luna', 'pez', 'violeta', 'arena', 'olas'];
const wall = { olas: { x: 0, y: 1, size: 0.85 } };

test('a device that connects takes the look of the other one, even a look from before this was kept', () => {
  const pc = device({ owned, coin: 'luna', trail: 'violeta', footprint: 'arena', murals: wall, sound: true });
  const phone = device({ owned: ['pez'], coin: 'pez', control: 'flick' });
  save({ ...load(phone), coin: 'cuarta' }, phone, 5000);
  save({ ...load(phone), coin: 'pez' }, phone, 6000); // chosen later, but this one is the guest
  giveWay(phone);
  join(sent(pc), phone);
  expect(look(phone)).toEqual(look(pc));
  expect(look(pc)).toMatchObject({ coin: 'luna', trail: 'violeta', footprint: 'arena' });
  expect(Object.keys(look(phone).murals)).toEqual(['olas']);
  expect(load(phone)).toMatchObject({ sound: false, control: 'flick' });
});

test('afterwards the latest change of look wins in both, whatever is played meanwhile', () => {
  const pc = device({ owned, coin: 'luna' });
  const phone = device({ owned, coin: 'luna' });
  save({ ...load(phone), coin: 'pez' }, phone, 1000);
  save({ ...load(pc), best: 9 }, pc, 2000); // playing is not changing the look
  join(sent(phone), pc);
  expect(look(pc).coin).toBe('pez');
  save({ ...load(pc), trail: 'violeta', coin: 'cuarta' }, pc, 10); // a clock that runs behind
  join(sent(pc), phone);
  expect(look(phone)).toMatchObject({ coin: 'cuarta', trail: 'violeta' });
  join(sent(device()), phone); // a new device never undresses the others
  expect(look(phone)).toMatchObject({ coin: 'cuarta', trail: 'violeta' });
  expect(load(phone).best).toBe(9);
});

test('a dressed guest takes even the untouched look of the player it joins', () => {
  const pc = device();
  const phone = device({ owned, coin: 'luna', trail: 'violeta', murals: wall });
  const prefs = load(phone);
  Object.assign(prefs, giveWay(phone));
  save(prefs, phone, 9000); // the page goes on with what it had in memory
  join(sent(pc), phone);
  expect(look(phone)).toEqual(look(pc));
  join(sent(phone), pc);
  expect(look(pc)).toEqual({ coin: 'cuarta', trail: null, footprint: null, murals: {} });
  expect(load(phone).owned).toEqual(expect.arrayContaining(owned));
});

test('a tab that fell behind saves its score without undoing the look chosen in another', () => {
  const storage = device({ owned, coin: 'luna' });
  const behind = load(storage);
  const front = load(storage);
  front.coin = 'pez';
  save(front, storage, 1000);
  behind.best = 8;
  save(behind, storage, 2000);
  expect(load(storage)).toMatchObject({ coin: 'pez', best: 8, styled: 1000 });
  expect(behind.coin).toBe('pez');
  behind.coin = 'cuarta'; // now it knows, so this is a choice
  save(behind, storage, 3000);
  expect(load(storage)).toMatchObject({ coin: 'cuarta', styled: 3000 });
});

test('a full store keeps the look of this visit in memory', () => {
  const raw = JSON.stringify({ owned, coin: 'luna' });
  const full = { getItem: () => raw, setItem: () => { throw new Error('full'); } };
  const prefs = load(full);
  prefs.coin = 'pez';
  expect(save(prefs, full)).toBe(false);
  expect(save(prefs, full)).toBe(false);
  expect(prefs.coin).toBe('pez');
});
