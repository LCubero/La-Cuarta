import { YARDS } from './yards.js';
import { LEVELS, isOpen, totalStars } from './levels.js';
import { RIVALS } from './rival.js';
import { AWARDS } from './awards.js';

const $ = id => document.getElementById(id);
const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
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
    const main = button(choices, 'Retos', levels, 'challenges');
    add(main, 'span', `★ ${totalStars(prefs.progress)} / ${LEVELS.length * 3}`);
    button(choices, 'Práctica', () => setup(false), 'practice');
    button(choices, 'Duelo', () => setup(true), 'duel');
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
    page(duel ? 'Duelo' : 'Práctica');
    function select(label, options, current) {
      const field = add(choices, 'label', label);
      const list = add(field, 'select');
      for (const [id, name] of options) add(list, 'option', name).value = id;
      if (current) list.value = current;
      return list;
    }
    const places = yards.filter(([id]) => id === 'barrio' || LEVELS.some(l => l.yard === id && open(l)));
    const yard = select('Lugar', places.map(([id, y]) => [id, y.name]));
    if (places.length < yards.length) add(choices, 'p', 'Abre más lugares en Retos.');
    const rival = duel && select('Con quién juegas', [['', 'Dos en este dispositivo'], ...RIVALS.map(r => [r.id, r.name])], prefs.rival);
    if (duel) {
      const hint = add(choices, 'p');
      rival.onchange = () => { hint.textContent = RIVALS.find(r => r.id === rival.value)?.text ?? 'Jueguen por turnos.'; };
      rival.onchange();
    }
    button(choices, 'Jugar', () => launch({ yard: yard.value, duel, rival: duel ? rival.value || null : null }), 'play');
  }
  const level = l => launch({ yard: l.yard, level: l });
  function levels() {
    page('Retos', true);
    const next = LEVELS.find(l => open(l) && !prefs.progress[l.id]);
    for (const [id, yard] of yards) {
      add(choices, 'h2', yard.name);
      const list = add(choices, 'ol');
      for (const l of LEVELS.filter(l => l.yard === id)) {
        const item = button(add(list, 'li'), l.name, () => level(l));
        item.disabled = !open(l);
        const count = prefs.progress[l.id] || 0;
        const badge = add(item, 'span', item.disabled ? 'Bloqueado' : stars(count));
        if (count) item.setAttribute('aria-label', `${l.name}, ${count} de 3 estrellas`);
        if (l === next) {
          item.className = 'primary';
          item.setAttribute('aria-current', 'step');
          badge.textContent = 'Sigue aquí';
        }
      }
    }
    choices.querySelector('.primary')?.focus();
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
      add(card, 'h2', a.name);
      add(card, 'p', a.text);
      add(card, 'strong', prefs.awards.includes(a.id) ? '★ Conseguido' : 'Pendiente');
    }
  }
  return { index, result };
}
