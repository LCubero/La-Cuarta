import { YARDS } from './yards.js';
import { LEVELS, isOpen, totalStars } from './levels.js';
import { RIVALS } from './rival.js';
import { AWARDS } from './awards.js';

const $ = id => document.getElementById(id);
const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
// The open hand of the coin, thumb to little finger: the "cuarta".
const COIN = '<svg viewBox="0 0 512 512" aria-hidden="true"><circle class="rim" cx="256" cy="256" r="250"/><circle class="face" cx="256" cy="256" r="212"/><path transform="translate(61 72) scale(.76)" d="M56 256Q56 230 91 243L168 270Q187 276 179 249L121 111C112 81 145 74 157 99L218 213Q227 227 228 205L218 53C216 21 256 20 258 52L273 202Q277 219 284 202L326 85C336 58 369 71 362 99L330 246Q327 264 345 258L430 239Q456 232 456 256Q456 269 439 277L364 327Q317 360 312 416Q251 436 190 416Q184 373 124 332L69 281Q56 270 56 256Z"/></svg>';
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>';
function add(parent, tag, text = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  return el;
}
function button(parent, text, action, id) {
  const el = add(parent, 'button', text);
  if (id) el.id = id;
  el.onclick = action;
  return el;
}

export function screens(prefs, start, home, toggleSound) {
  const menu = $('menu');
  const choices = $('choices');
  const yards = Object.entries(YARDS);
  const open = level => isOpen(LEVELS.indexOf(level), prefs.progress);
  const launch = options => {
    menu.hidden = true;
    document.body.classList.remove('browsing');
    start(options);
  };
  function page(title, wide = false) {
    document.body.classList.add('browsing');
    menu.hidden = false;
    menu.classList.toggle('wide', wide);
    $('back').hidden = title === 'La Cuarta';
    $('title').textContent = title;
    choices.className = '';
    choices.replaceChildren();
    menu.scrollTop = 0;
    $('title').focus();
  }
  $('back').onclick = home;
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !menu.hidden && !$('back').hidden && !document.querySelector('dialog[open]')) home();
  });
  function index() {
    page('La Cuarta');
    choices.className = 'home';
    const logo = add(choices, 'div');
    logo.className = 'logo';
    logo.innerHTML = COIN;
    add(choices, 'p', 'Una pared, dos monedas y una cuarta.').className = 'motto';
    const main = button(choices, 'Retos', levels, 'challenges');
    add(main, 'span', `★ ${totalStars(prefs.progress)} / ${LEVELS.length * 3}`);
    add(button(choices, 'Práctica', () => setup(false), 'practice'), 'span', 'A tu ritmo');
    add(button(choices, 'Duelo', () => setup(true), 'duel'), 'span', 'De a dos o contra un rival');
    const medals = button(choices, 'Logros', awards, 'awards');
    add(medals, 'span', `${prefs.awards.length} / ${AWARDS.length}`);
    const tools = add(choices, 'div');
    tools.className = 'row';
    const sound = button(tools, 'Sonido', () => {
      toggleSound();
      sound.setAttribute('aria-pressed', prefs.sound);
    }, 'menu-sound');
    sound.setAttribute('aria-pressed', prefs.sound);
    button(tools, 'Cómo se juega', () => $('guide').showModal());
    main.focus();
  }
  function setup(duel) {
    page(duel ? 'Duelo' : 'Práctica', duel);
    function cards(name, label, options, current) {
      const field = add(choices, 'fieldset');
      field.className = 'cards ' + name;
      add(field, 'legend', label);
      for (const { id, title, text } of options) {
        const card = add(field, 'label');
        card.dataset.id = id;
        const input = add(card, 'input');
        Object.assign(input, { type: 'radio', name, value: id, checked: id === current });
        const body = add(card, 'span');
        if (name === 'place') add(body, 'i').className = 'view ' + id;
        add(body, 'b', title);
        if (text) add(body, 'small', text);
      }
      return () => field.querySelector(':checked').value;
    }
    const rival = duel && cards('rival', 'Con quién juegas', [{ id: '', title: 'Dos personas', text: 'Por turnos, en este dispositivo.' },
      ...RIVALS.map(r => ({ id: r.id, title: r.name, text: r.text }))], prefs.rival ?? '');
    const yard = cards('place', 'Dónde', yards.map(([id, y]) => ({ id, title: y.name.replace(' del tren', '') })), 'barrio');
    button(choices, 'Jugar', () => launch({ yard: yard(), duel, rival: duel ? rival() || null : null }), 'play');
  }
  const level = l => launch({ yard: l.yard, level: l });
  function levels() {
    page('Retos', true);
    const next = LEVELS.find(l => open(l) && !prefs.progress[l.id]);
    if (next) button(choices, `Seguir: ${next.name}`, () => level(next), 'continue');
    const map = add(choices, 'div');
    map.className = 'map';
    for (const [id, yard] of yards) {
      const place = add(map, 'section');
      const own = LEVELS.filter(l => l.yard === id);
      const banner = add(place, 'div');
      banner.className = 'view ' + id;
      const head = add(place, 'div');
      head.className = 'row';
      add(head, 'h2', yard.name);
      add(head, 'span', `★ ${own.reduce((sum, l) => sum + (prefs.progress[l.id] || 0), 0)} / ${own.length * 3}`);
      const list = add(place, 'ol');
      own.forEach((l, i) => {
        const item = button(add(list, 'li'), '', () => level(l));
        item.disabled = !open(l);
        item.title = l.name;
        const count = prefs.progress[l.id] || 0;
        add(item, 'b', String(i + 1));
        const badge = add(item, 'span', item.disabled ? '' : stars(count));
        if (item.disabled) badge.innerHTML = LOCK;
        item.setAttribute('aria-label', `${i + 1}. ${l.name}, ${item.disabled ? 'bloqueado' : `${count} de 3 estrellas`}`);
        if (l === next) {
          item.className = 'primary';
          item.setAttribute('aria-current', 'step');
        }
      });
    }
    (choices.querySelector('#continue') ?? $('back')).focus();
  }
  function result(run) {
    page(run.won ? '¡Lo lograste!' : '¡Otro intento!');
    add(choices, 'h2', run.level.name);
    const rating = add(choices, 'p', stars(run.stars));
    rating.className = 'stars';
    rating.setAttribute('role', 'img');
    rating.setAttribute('aria-label', run.stars + ' de 3 estrellas');
    add(choices, 'p', run.won ? `Tiros: ${run.used}` : run.level.hint);
    const next = LEVELS[LEVELS.indexOf(run.level) + 1];
    if (run.won && next) button(choices, 'Siguiente', () => level(next));
    button(choices, 'Repetir', () => level(run.level));
    button(choices, 'Retos', levels);
    const main = choices.querySelector('button');
    main.className = 'primary';
    main.focus();
  }
  function awards() {
    page('Logros', true);
    const list = add(choices, 'ul');
    for (const a of AWARDS) {
      const card = add(list, 'li');
      const own = prefs.awards.includes(a.id);
      card.className = own ? 'own' : '';
      const medal = add(card, 'div');
      medal.className = 'medal';
      medal.innerHTML = own ? COIN : LOCK;
      add(card, 'h2', a.name);
      add(card, 'p', a.text);
      add(card, 'strong', own ? '★ Conseguido' : 'Pendiente');
    }
  }
  return { index, result };
}
