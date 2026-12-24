import { YARDS } from './yards.js';
import { LEVELS, isOpen, totalStars } from './levels.js';
import { RIVALS } from './rival.js';
import { AWARDS } from './awards.js';

import { ICONS, PORTRAITS, HAPPY_PORTRAITS, YARD_IMAGES, PAGE_ICON } from './art.js';
import { SHOP, balance, buy } from './shop.js';
import { coinImage, decorate } from './textures.js';
import { ALL_COINS as COINS, progressOf, unlocked } from './collection.js';
import { today, dailyLevel, dayNumber } from './daily.js';
import { save } from './store.js';
import { canFill, filled } from './fullscreen.js';

const $ = id => document.getElementById(id);
const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const LOCK = ICONS.candado;
const shortDay = day => new Date(day + 'T12:00:00').toLocaleDateString('es-CR', { day: 'numeric', month: 'long' });
/** A button of the play bar: icon to see, words to hear and to read on hover. */
export function face(el, icon, label) {
  el.innerHTML = ICONS[icon];
  el.title = label;
  el.setAttribute('aria-label', label);
}
export function soundFace(el, on) {
  el.innerHTML = ICONS[on ? 'sonido' : 'silencio'];
  el.append(on ? 'Sonido activado' : 'Activar sonido');
  el.dataset.on = on; // the words already say the state: a pressed state would say it twice
}
export function fillFace(el) {
  el.hidden = !canFill;
  el.innerHTML = ICONS[filled() ? 'reducir' : 'completa'];
  el.append(filled() ? 'Salir de pantalla completa' : 'Pantalla completa');
}
function image(parent, src, alt = '') {
  const img = add(parent, 'img');
  Object.assign(img, { src, alt });
  return img;
}

function days(daily, date) {
  const count = daily.last && dayNumber(date) - dayNumber(daily.last) <= 1 ? daily.streak : 0;
  return count === 1 ? '1 día' : count + ' días';
}

const phrases = {
  start: ['¡Juguemos!', '¡Qué gusto!', '¡Dale, vamos!'],
  good: ['¡Qué buena!', '¡Así se hace!', '¡Qué pulso!'],
  miss: ['¡Ánimo!', '¡A la próxima!', '¡Vamos de nuevo!'],
  win: ['¡Buen duelo!', '¡Pura vida!', '¡Qué partida!'],
  lose: ['¡Bien ganado!', '¡Qué nivel!', '¡Te luciste!'],
};
let line = 0;
export function greet(rival, moment) {
  const box = $('greeting');
  box.hidden = !rival;
  if (!rival) return;
  const happy = ['good', 'win', 'lose'].includes(moment);
  box.innerHTML = (happy ? HAPPY_PORTRAITS : PORTRAITS)[rival.id];
  box.append(phrases[moment][line++ % phrases[moment].length]);
}

export function announce(fresh, owned, prefs) {
  const notices = fresh.map(id => '★ ' + AWARDS.find(a => a.id === id).name);
  for (const id of unlocked(prefs)) {
    if (!owned.includes(id)) notices.push('¡Nueva moneda: ' + COINS.find(c => c.id === id).name + '!');
  }
  $('toast').textContent = notices.join(' · ');
  return notices.length > 0;
}

export function hintAt(x, y) {
  const canvas = $('view');
  const hint = $('hint');
  const text = 'Jala ↓';
  const left = x > canvas.clientWidth / 2;
  const label = left ? text + ' →' : '← ' + text;
  if (hint.textContent !== label) hint.textContent = label;
  const pad = Math.max(36, Math.min(canvas.clientWidth, canvas.clientHeight) * 0.11);
  const offset = left ? x - pad - hint.offsetWidth : x + pad;
  hint.style.left = Math.max(0, Math.min(offset, canvas.clientWidth - hint.offsetWidth)) + 'px';
  hint.style.top = Math.max(0, Math.min(y - 15, canvas.clientHeight - 32)) + 'px';
}

export function flyCoin(id, x, y) {
  const dest = ($('score').querySelector('.main') ?? $('score')).getBoundingClientRect();
  const prize = $('prize');
  prize.src = coinImage(id);
  prize.animate([
    { transform: `translate(${x}px,${y}px) scale(.4)`, opacity: 0 },
    { opacity: 1, offset: 0.22 },
    { transform: `translate(${dest.left + dest.width / 2}px,${dest.top}px) rotate(360deg)`, opacity: 0 },
  ], { duration: 700, easing: 'ease-in', delay: 150 });
}

/** The score bar: one box per number, always with its name. The main one is what the player is after. */
export function stats(items) {
  const bar = $('score');
  const same = items.map(i => i.label).join() === [...bar.children].map(el => el.lastChild.textContent).join();
  if (!same) bar.replaceChildren(...items.map(() => document.createElement('span')));
  items.forEach(({ label, value, hearts, stars: count, main, warn, silver }, i) => {
    const el = bar.children[i];
    const before = el.firstChild?.dataset.value;
    const now = String(value ?? hearts ?? count);
    el.className = [main && 'main', warn && 'warn', silver && 'silver'].filter(Boolean).join(' ');
    if (before === now) return;
    el.replaceChildren();
    const number = add(el, 'b', count === undefined ? now : stars(count));
    number.dataset.value = now;
    if (hearts !== undefined) number.innerHTML = [0, 1, 2].map(n => n < hearts ? ICONS.vida : ICONS.vida.replace('<svg', '<svg class="lost"')).join('');
    if (value === undefined) {
      number.setAttribute('role', 'img');
      number.setAttribute('aria-label', now + ' de 3');
    }
    add(el, 'small', label);
    if (before !== undefined && same && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      number.animate([{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 450, easing: 'ease-out' });
    }
  });
}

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

export function screens(prefs, start, home, toggleSound, leave, editMural, fill) {
  const menu = $('menu');
  const choices = $('choices');
  const yards = Object.entries(YARDS);
  const open = level => isOpen(LEVELS.indexOf(level), prefs.progress);
  const launch = options => {
    menu.hidden = true;
    document.body.classList.remove('browsing');
    start(options);
  };
  let dayTimer;
  let refreshCollection;
  function page(title, wide = false) {
    clearTimeout(dayTimer);
    document.body.classList.add('browsing');
    menu.hidden = false;
    menu.classList.toggle('wide', wide);
    $('back').hidden = title === 'La Cuarta';
    $('title').textContent = title;
    $('back').textContent = 'Inicio';
    $('back').onclick = home;
    refreshCollection = null;
    choices.className = '';
    choices.replaceChildren();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      choices.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1 }], 190);
    }
    menu.scrollTop = 0;
    $('title').focus();
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !menu.hidden && !$('back').hidden && $('editor').hidden && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      $('back').click();
    }
  });
  const tutorial = () => launch({ yard: 'barrio', tutorial: true });
  const streak = () => launch({ streak: true });
  const daily = () => level(dailyLevel(today()));
  const upcoming = () => LEVELS.find(l => open(l) && !prefs.progress[l.id])
    ?? LEVELS.find(l => prefs.progress[l.id] < 3);
  $('learn').onclick = () => {
    // After the dialog has closed and the game has resumed.
    $('guide').addEventListener('close', () => leave(tutorial), { once: true });
    $('guide').close();
  };
  function index() {
    page('La Cuarta');
    choices.className = 'home';
    const next = upcoming();
    const resume = next ? () => level(next) : levels;
    const main = button(choices, prefs.tutorial ? 'Seguir los retos' : 'Aprende a jugar',
      prefs.tutorial ? resume : tutorial, 'launch');
    main.className = 'primary';
    add(main, 'span', prefs.tutorial ? next ? `Reto ${LEVELS.indexOf(next) + 1} de ${LEVELS.length} · ${next.name}` : 'Todos superados' : 'Un tiro y listo');
    const coin = image(main, coinImage(prefs.coin), COINS.find(c => c.id === prefs.coin).name);
    main.prepend(coin);
    function tile(id, icon, title, detail, action) {
      const el = button(choices, '', action, id);
      el.innerHTML = ICONS[icon];
      add(el, 'b', title);
      if (detail) add(el, 'span', detail);
      return el;
    }
    tile('streak', 'racha', 'Racha', 'Récord ' + prefs.streak, streak);
    const challenge = tile('daily', 'dia', 'Reto del día', 'Pendiente', daily);
    function refreshDay() {
      clearTimeout(dayTimer);
      if (!challenge.isConnected) return;
      const midnight = new Date();
      midnight.setHours(24, 0, 0, 0);
      dayTimer = setTimeout(refreshDay, midnight - Date.now() + 100);
      const current = today();
      const done = prefs.daily.last === current;
      challenge.lastChild.textContent = (done ? stars(prefs.daily.stars) : 'Pendiente hoy') + (days(prefs.daily, current) === '0 días' ? '' : ' · ' + days(prefs.daily, current));
    }
    refreshDay();
    document.onvisibilitychange = () => { if (!document.hidden) refreshDay(); }; // timers sleep with the device
    tile('duel', 'duelo', 'Duelo', 'A 5 o 10 puntos', () => setup(true));
    tile('practice', 'practica', 'Práctica', 'A tu ritmo', () => setup(false));
    tile('challenges', 'retos', 'Retos', '★ ' + totalStars(prefs.progress) + ' / ' + LEVELS.length * 3, levels);
    tile('collection', 'coleccion', 'Personalizar', balance(prefs) + ' ★ para gastar', () => collection());
    tile('awards', 'logros', 'Tu progreso', 'Logros: ' + prefs.awards.length + ' de ' + AWARDS.length, awards);
    tile('guide-link', 'ayuda', 'Cómo se juega', '', () => $('guide').showModal());
    const sound = button(choices, '', () => { toggleSound(); soundFace(sound, prefs.sound); }, 'menu-sound');
    soundFace(sound, prefs.sound);
    fillFace(button(choices, '', fill, 'menu-fill'));
    main.focus({ preventScroll: true });
  }
  function collection(back) {
    page('Personalizar', true);
    if (back) {
      $('back').textContent = 'Pausa';
      $('back').onclick = () => {
        refreshCollection = null;
        menu.hidden = true;
        document.body.classList.remove('browsing');
        back();
      };
    }
    choices.className = 'collection';
    const wallet = add(choices, 'strong');
    const status = add(choices, 'div');
    status.setAttribute('role', 'status');
    add(choices, 'p', 'Gana estrellas en Retos. Los diseños no cambian el tiro.');
    const tabs = add(choices, 'div');
    tabs.className = 'categories';
    const intro = add(choices, 'p');
    const groups = [];
    const cards = [];
    let pending = null;
    function refresh() {
      const available = balance(prefs);
      wallet.textContent = 'Estrellas para gastar: ' + available;
      for (const { card, item, type, action } of cards) {
        const active = type === 'graffiti' ? !!prefs.murals[item.id] : prefs[type] === item.id;
        if (type === 'trail') card.querySelector('img').src = coinImage(prefs.coin);
        if (item.price) card.querySelector('small').textContent = prefs.owned.includes(item.id) ? 'Comprado' : item.price + ' estrellas';
        const missing = item.price - available;
        const owned = item.need || prefs.owned.includes(item.id);
        if (item.need) {
          const { now, goal } = progressOf(item, prefs);
          card.disabled = now < goal;
          if (card.disabled) {
            const units = { stars: 'Estrellas', days: 'Días', streak: 'Monedas' };
            action.textContent = goal === 1 ? 'Por ganar' : units[item.need.type] + ': ' + now + ' de ' + goal;
            continue;
          }
        } else card.disabled = !owned && missing > 0;
        if (owned) card.setAttribute('aria-pressed', active);
        action.textContent = card.disabled
          ? missing === 1 ? 'Falta 1 estrella' : 'Faltan ' + missing + ' estrellas'
          : !owned ? pending === item.id ? 'Confirmar' : 'Comprar'
          : type === 'graffiti' ? active ? 'Mover o quitar' : 'Colocar'
          : !active ? 'Usar' : type === 'coin' ? 'En uso' : 'En uso · Quitar';
      }
    }
    function select(item, type) {
      let message;
      if (!item.need && !prefs.owned.includes(item.id)) {
        if (pending !== item.id) {
          pending = item.id;
          refresh();
          status.textContent = item.name + ': confirma la compra por ' + item.price + ' estrellas.';
          return;
        }
        message = buy(prefs, item.id) ? 'Compra realizada' : 'No se pudo comprar';
      } else if (type !== 'graffiti') {
        const remove = type !== 'coin' && prefs[type] === item.id;
        prefs[type] = remove ? null : item.id;
        message = remove ? 'Se quitó' : 'En uso';
      }
      pending = null;
      save(prefs);
      refresh();
      if (type === 'graffiti' && prefs.owned.includes(item.id)) {
        return editMural(item, () => {
          refresh();
          $(item.id).focus();
        });
      }
      status.textContent = item.name + ': ' + message + '. ' + wallet.textContent;
    }
    for (const [type, title] of [['coin', 'Monedas'], ['trail', 'Estelas'], ['graffiti', 'Grafitis']]) {
      const group = add(choices, 'div');
      group.className = 'designs';
      const tab = button(tabs, title, () => {
        pending = null;
        for (const entry of groups) {
          entry.group.hidden = entry.group !== group;
          entry.tab.setAttribute('aria-pressed', entry.tab === tab);
        }
        intro.textContent = {
          coin: 'La moneda que tiras.',
          trail: 'El rastro que deja en el aire.',
          graffiti: 'Dibujos para tu pared. Ponlos donde quieras en todos los patios.',
        }[type];
        refresh();
      }, 'show-' + type);
      groups.push({ group, tab });
      if (type === 'coin') add(group, 'h2', 'Se ganan jugando');
      let shop = false;
      for (const item of type === 'coin' ? COINS : SHOP.filter(i => i.type === type)) {
        if (type === 'coin' && item.price && !shop) {
          add(group, 'h2', 'Con estrellas');
          shop = true;
        }
        const card = button(group, '', () => select(item, type), item.id);
        if (type === 'coin') image(card, coinImage(item.id));
        else {
          const preview = add(card, 'canvas');
          preview.width = preview.height = 200;
          decorate(preview.getContext('2d'), item.id);
          if (type === 'trail') image(card, coinImage(prefs.coin)).className = 'sample-coin';
          else preview.className = 'plaster';
        }
        add(card, 'b', item.name);
        add(card, 'small', item.text ?? item.price + ' estrellas');
        cards.push({ card, item, type, action: add(card, 'strong') });
      }
    }
    refreshCollection = refresh;
    groups[0].tab.click();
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
        if (name === 'place') image(body, YARD_IMAGES[id]).className = 'view';
        if (name === 'rival') add(body, 'i').innerHTML = PORTRAITS[id] ?? ICONS.duelo;
        add(body, 'b', title);
        if (text) add(body, 'small', text);
      }
      return () => field.querySelector(':checked').value;
    }
    const rival = duel && cards('rival', 'Con quién juegas', [{ id: '', title: 'Dos personas', text: 'Por turnos, en este dispositivo.' },
      ...RIVALS.map(r => ({ id: r.id, title: r.name, text: r.text }))], prefs.rival ?? '');
    const yard = cards('place', 'Dónde', yards.map(([id, y]) => ({ id, title: y.name.replace(' del tren', '') })), 'barrio');
    const goal = duel && cards('length', 'Meta', [{ id: '5', title: 'Corto · 5 puntos' }, { id: '10', title: 'Largo · 10 puntos' }], '5');
    button(choices, 'Jugar', () => launch({ yard: yard(), duel, goal: duel && Number(goal()), rival: duel ? rival() || null : null }), 'play');
  }
  const level = l => launch({ yard: l.yard, level: l });
  function levels() {
    page('Retos', true);
    const next = LEVELS.find(l => open(l) && !prefs.progress[l.id]);
    if (next) button(choices, `Seguir: reto ${LEVELS.indexOf(next) + 1} · ${next.name}`, () => level(next), 'continue');
    const map = add(choices, 'div');
    map.className = 'map';
    for (const [id, yard] of yards) {
      const place = add(map, 'section');
      const own = LEVELS.filter(l => l.yard === id);
      image(place, YARD_IMAGES[id]).className = 'view';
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
  /** Only a text and the address of the game: nothing about the player leaves the device by itself. */
  function share(text) {
    if (!navigator.share && !navigator.clipboard) return; // neither exists without https
    const url = location.origin + location.pathname;
    const el = button(choices, 'Compartir', async () => {
      try {
        if (navigator.share) await navigator.share({ text, url });
        else {
          await navigator.clipboard.writeText(text + ' ' + url);
          el.textContent = 'Copiado: ya puedes pegarlo';
        }
      } catch (error) {
        if (error.name !== 'AbortError') el.textContent = 'No se pudo compartir'; // closing the sheet is fine
      }
    }, 'share');
  }
  function streakEnd(s, old) {
    page(s.wins > old ? '¡Nuevo récord!' : 'Fin de la racha');
    image(choices, coinImage(prefs.coin)).className = 'logo';
    add(choices, 'h2', s.wins + ' en fila · Récord anterior: ' + old);
    button(choices, 'Otra racha', streak).className = 'primary';
    if (s.wins) share(`Gané ${s.wins === 1 ? 'una moneda' : s.wins + ' monedas seguidas'} en La Cuarta. ¿Me ganas?`);
  }
  function learned() {
    page('¡Ya sabes jugar!');
    add(choices, 'p', 'Rebota en la pared y toca la moneda o queda a 20 cm o menos. Para afinar, toca la pared antes de jalar.');
    button(choices, 'Jugar los retos', () => level(upcoming() ?? LEVELS[0])).className = 'primary';
  }
  function result(run, date) {
    page(run.won ? '¡Lo lograste!' : '¡Otro intento!');
    add(choices, 'h2', run.level.name);
    const rating = add(choices, 'p', stars(run.stars));
    rating.className = 'stars';
    rating.setAttribute('role', 'img');
    rating.setAttribute('aria-label', run.stars + ' de 3 estrellas');
    add(choices, 'p', run.won ? `Tiros: ${run.used}` : run.level.hint);
    if (date) add(choices, 'p', shortDay(date) + ' · ' + days(prefs.daily, date) + ' · Mejor: ' + stars(prefs.daily.last === date ? prefs.daily.stars : 0));
    const next = !date && LEVELS[LEVELS.indexOf(run.level) + 1];
    if (run.won && next) button(choices, 'Siguiente', () => level(next));
    button(choices, date && date !== today() ? 'Reto de hoy' : 'Repetir', date ? daily : () => level(run.level));
    if (date && run.won) share(`La Cuarta, reto del ${shortDay(date)}: ${stars(run.stars)}. ¿Lo logras?`);
    button(choices, 'Retos', levels);
    const main = choices.querySelector('button');
    main.className = 'primary';
    main.focus();
  }
  function awards() {
    page('Tu progreso', true);
    const { throws, wins, touches, duels } = prefs.counts;
    add(choices, 'h2', 'Estadísticas');
    const table = add(choices, 'dl');
    for (const [label, value] of [
      ['Tiros', throws],
      ['Monedas ganadas', wins],
      ['Tiros que ganan', throws ? Math.round(100 * wins / throws) + ' %' : '–'],
      ['Toques', touches],
      ['Mejor racha', prefs.streak],
      ['Récord en Práctica', prefs.best],
      ['Días seguidos, mejor', prefs.daily.best],
      ['Estrellas ganadas', totalStars(prefs.progress) + ' de ' + LEVELS.length * 3],
      ['Duelos ganados', duels],
    ]) {
      const box = add(table, 'div');
      add(box, 'dt', label);
      add(box, 'dd', String(value));
    }
    add(choices, 'small', 'Se guardan solo en este dispositivo. Los toques y los duelos se cuentan desde diciembre de 2026.');
    add(choices, 'h2', 'Logros');
    const list = add(choices, 'ul');
    for (const a of AWARDS) {
      const card = add(list, 'li');
      const own = prefs.awards.includes(a.id);
      card.className = own ? 'own' : '';
      const medal = add(card, 'div');
      medal.className = 'medal';
      if (own) image(medal, PAGE_ICON);
      else medal.innerHTML = LOCK;
      add(card, 'h2', a.name);
      add(card, 'p', a.text);
      add(card, 'strong', own ? '★ Conseguido' : 'Pendiente');
    }
  }
  return { collection, index, result, streakEnd, learned, syncCollection: () => refreshCollection?.() };
}
