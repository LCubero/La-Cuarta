import { t, locale, lang, setLang } from './i18n.js';
import { street, groupIndex, pathPoint } from './street.js';
import { rankPages, route, retoLabel, continuation, stalls, designState, nearest } from './menu.js';
import { copies, canAdd } from './murals.js';
import { YARDS } from './yards.js';
import { friendLink } from './friend.js';
import { LEVELS, isOpen, totalStars } from './levels.js';
import { RIVALS } from './rival.js';
import { AWARDS, earned } from './awards.js';

import { logo, ICONS, PORTRAITS, HAPPY_PORTRAITS, YARD_IMAGES, PAGE_ICON } from './art.js';
import { balance, buy, isNew } from './shop.js';
import { coinImage, decorate, mint } from './textures.js';
import { playTrail } from './preview.js';
import { ALL_COINS as COINS, available as canUse, catalogue, progressOf, unlocked, wardrobe } from './collection.js';
import { today, dailyLevel, dayNumber } from './daily.js';
import { giveWay, save } from './store.js';
import { updates } from './update.js';
import { ranking, rankingKey } from './ranking.js';
import { canFill, filled } from './fullscreen.js';

const $ = id => document.getElementById(id);
const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const LOCK = ICONS.candado;
const shortDay = day => new Date(day + 'T12:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'long' });
/** A button of the play bar: icon to see, words to hear and to read on hover. */
export function face(el, icon, label) {
  el.innerHTML = ICONS[icon];
  el.title = label;
  el.setAttribute('aria-label', label);
}
export function soundFace(el, on) {
  el.innerHTML = ICONS[on ? 'sonido' : 'silencio'];
  const label = on ? t('Sonido activado') : t('Activar sonido');
  if (el.id === 'menu-sound') face(el, on ? 'sonido' : 'silencio', label);
  else add(el, 'span', label);
  el.dataset.on = on; // the words already say the state: a pressed state would say it twice
}
export function fillFace(el) {
  el.hidden = !canFill;
  el.innerHTML = ICONS[filled() ? 'reducir' : 'completa'];
  const label = filled() ? t('Salir de pantalla completa') : t('Pantalla completa');
  if (el.id === 'menu-fill') face(el, filled() ? 'reducir' : 'completa', label);
  else add(el, 'span', filled() ? t('Ventana normal') : label);
}
function image(parent, src, alt = '') {
  const img = add(parent, 'img');
  Object.assign(img, { src, alt });
  return img;
}

function dayCount(daily, date) {
  const count = daily.last && dayNumber(date) - dayNumber(daily.last) <= 1 ? daily.streak : 0;
  return count;
}
function days(daily, date) {
  const count = dayCount(daily, date);
  return count === 1 ? t('1 día') : t`${count} días`;
}

const phrases = {
  start: [t('¡Juguemos!'), t('¡Qué gusto!'), t('¡Dale, vamos!')],
  good: [t('¡Qué buena!'), t('¡Así se hace!'), t('¡Qué pulso!')],
  miss: [t('¡Ánimo!'), t('¡A la próxima!'), t('¡Vamos de nuevo!')],
  win: [t('¡Buen duelo!'), t('¡Pura vida!'), t('¡Qué partida!')],
  lose: [t('¡Bien ganado!'), t('¡Qué nivel!'), t('¡Te luciste!')],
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
    if (!owned.includes(id)) notices.push(t`¡Nueva moneda: ${COINS.find(c => c.id === id).name}!`);
  }
  $('toast').textContent = notices.join(' · ');
  return notices.length > 0;
}

export function hintAt(x, y) {
  const canvas = $('view').parentElement;
  const hint = $('hint');
  const text = t('Jala ↓');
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
  items.forEach(({ label, value, hearts, stars: count, main, warn, copper, silver }, i) => {
    const el = bar.children[i];
    const before = el.firstChild?.dataset.value;
    const now = String(value ?? hearts ?? count);
    el.className = [main && 'main', warn && 'warn', copper && 'copper', silver && 'silver'].filter(Boolean).join(' ');
    if (before === now) return;
    el.replaceChildren();
    const number = add(el, 'b', count === undefined ? now : stars(count));
    number.dataset.value = now;
    if (hearts !== undefined) number.innerHTML = [0, 1, 2].map(n => n < hearts ? ICONS.vida : ICONS.vida.replace('<svg', '<svg class="lost"')).join('');
    if (value === undefined) {
      number.setAttribute('role', 'img');
      number.setAttribute('aria-label', t`${now} de 3`);
    }
    add(el, 'small', label);
    if (before !== undefined && same && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      number.animate([{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 450, easing: 'ease-out' });
    }
  });
}

export function add(parent, tag, text = '') {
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

export function screens(prefs, start, home, toggleSound, leave, editMural, fill, syncProgress) {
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
  let offerUpdate;
  const updated = updates(__VERSION__);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) offerUpdate?.(); });
  $('version').textContent = t`Versión ${__VERSION__}`;
  let refreshCollection, thumbnails;
  /** The way out, always first in the page and always saying where it leads. */
  function backTo(label, action) {
    const back = $('back');
    back.innerHTML = ICONS[action === home ? 'inicio' : 'izquierda'];
    back.append(label);
    back.onclick = action;
  }
  /** What the page is about, large, before its choices. */
  const sheet = () => {
    const el = add(choices, 'div');
    el.className = 'sheet';
    return el;
  };
  function confetti() {
    const box = add(choices, 'div');
    box.className = 'confetti';
    box.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 22; i++) {
      const piece = add(box, 'i');
      piece.style.left = (i * 37 % 100) + '%';
      piece.style.animationDelay = (i * 53 % 70) / 100 + 's';
    }
  }
  function titleCorner() {
    const slot = add($('title').parentElement, 'div');
    slot.className = 'title-corner';
    return slot;
  }
  function page(title, wide = false, mood = '') {
    menu.querySelector('.title-corner')?.remove();
    menu.dataset.mood = mood === 'home' ? '' : mood;
    clearTimeout(dayTimer);
    document.body.classList.add('browsing');
    menu.hidden = false;
    menu.classList.toggle('wide', wide);
    $('back').hidden = mood === 'home';
    $('title').textContent = title;
    backTo(t('Inicio'), home);
    thumbnails?.disconnect();
    refreshCollection = null;
    choices.onkeydown = null;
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
  const upcoming = () => continuation(prefs.progress);
  $('learn').onclick = () => {
    // After the dialog has closed and the game has resumed.
    $('guide').addEventListener('close', () => leave(tutorial), { once: true });
    $('guide').close();
  };
  function index() {
    page(t('La Cuarta'), false, 'home');
    choices.className = 'home';
    const next = upcoming();
    const resume = next ? () => level(next) : () => setup(true);
    const main = button(choices, !prefs.tutorial ? t('Aprende a jugar') : next ? t('Seguir los retos') : t('Nuevo duelo'),
      prefs.tutorial ? resume : tutorial, 'launch');
    main.className = 'primary';
    add(main, 'span', prefs.tutorial ? next ? t`Reto ${LEVELS.indexOf(next) + 1} de ${LEVELS.length} · ${next.name}` : t('Ya tienes todas las estrellas') : t('Un tiro y listo'));
    main.insertAdjacentHTML('afterbegin', ICONS.seguir);
    const brand = add(choices, 'div');
    brand.className = 'brand';
    brand.innerHTML = logo();
    const motto = add(brand, 'p', t('Una pared. Dos monedas. Una cuarta.'));
    offerUpdate = async () => {
      // In place of the motto and only here: a game under way is never interrupted.
      if (await updated() && motto.isConnected) motto.replaceWith(button(brand, t('Hay una versión nueva · Actualizar'), () => location.reload(), 'update'));
    };
    offerUpdate();
    function tile(id, icon, title, detail, action) {
      const el = button(choices, '', action, id);
      el.innerHTML = ICONS[icon];
      add(el, 'b', title);
      if (detail) add(el, 'span', detail);
      return el;
    }
    tile('streak', 'racha', t('Racha'), t`Récord ${prefs.streak}`, streak);
    const challenge = tile('daily', 'dia', t('Reto del día'), t('Pendiente'), daily);
    function refreshDay() {
      clearTimeout(dayTimer);
      if (!challenge.isConnected) return;
      const midnight = new Date();
      midnight.setHours(24, 0, 0, 0);
      dayTimer = setTimeout(refreshDay, midnight - Date.now() + 100);
      const current = today();
      const done = prefs.daily.last === current;
      challenge.lastChild.textContent = (done ? stars(prefs.daily.stars) : t('Pendiente hoy')) + (!dayCount(prefs.daily, current) ? '' : ' · ' + days(prefs.daily, current));
    }
    refreshDay();
    document.onvisibilitychange = () => { if (!document.hidden) refreshDay(); }; // timers sleep with the device
    tile('duel', 'duelo', t('Duelo'), t('A 5 o 10 puntos'), () => setup(true));
    tile('practice', 'practica', t('Práctica'), t('A tu ritmo'), () => setup(false));
    tile('challenges', 'retos', t('Retos'), '★ ' + totalStars(prefs.progress) + ' / ' + LEVELS.length * 3, () => levels());
    tile('collection', 'coleccion', t('Personalizar'), t`${balance(prefs)} ★ para gastar`, () => collection());
    tile('awards', 'logros', t('Tu progreso'), t`Logros: ${prefs.awards.length} de ${AWARDS.length}`, awards);
    tile('guide-link', 'ayuda', t('Cómo se juega'), '', () => $('guide').showModal());
    // Only here: changing the language loads the page again, and a game would be lost.
    const other = lang === 'es' ? 'en' : 'es';
    const language = button(choices, other.toUpperCase(), () => setLang(other), 'language');
    language.lang = other;
    language.title = other === 'en' ? 'English' : 'Español';
    // Whoever speaks to the phone says what is written on the button.
    language.setAttribute('aria-label', `${language.textContent}, ${language.title}`);
    const sound = button(choices, '', () => { toggleSound(); soundFace(sound, prefs.sound); }, 'menu-sound');
    soundFace(sound, prefs.sound);
    fillFace(button(choices, '', fill, 'menu-fill'));
    const tools = add(choices, 'div');
    tools.className = 'utilities';
    const total = button(tools, totalStars(prefs.progress) + ' / ' + LEVELS.length * 3, awards, 'star-count');
    total.insertAdjacentHTML('afterbegin', ICONS.estrella);
    total.setAttribute('aria-label', t`${total.textContent} estrellas. Tu progreso`);
    add(total, 'span', '›').setAttribute('aria-hidden', 'true');
    tools.append(language, sound, $('menu-fill'), $('guide-link'));
    const modes = add(choices, 'div');
    modes.className = 'games';
    modes.append($('streak'), $('duel'), $('practice'), challenge);
    const board = tile('ranking', 'ranking', t('Ranking'), t('Mejores rachas'), () => leaderboard());
    add(choices, 'nav').append($('challenges'), board, $('collection'), $('awards'));
    main.focus({ preventScroll: true, focusVisible: false });
  }
  /** A page opened in the middle of a game: the way out is the menu of that game, still in pause. */
  function overGame(back) {
    if (!back) return;
    backTo(t('Menú'), () => {
      refreshCollection = null;
      menu.hidden = true;
      document.body.classList.remove('browsing');
      back();
    });
  }
  const visited = {};
  function collection(back) {
    page(t('Personalizar'), true);
    overGame(back);
    choices.className = 'collection';
    const corner = titleCorner();
    const tabs = add(choices, 'div');
    tabs.className = 'categories';
    const market = add(choices, 'div');
    market.className = 'market';
    const bar = add(choices, 'div');
    bar.className = 'selection';
    const art = add(bar, 'div');
    const info = add(bar, 'div');
    const wallet = add(info, 'strong');
    const name = add(info, 'b');
    const detail = add(info, 'span');
    const actions = add(bar, 'div');
    const use = button(actions, '', act);
    use.className = 'primary';
    const cancel = button(actions, t('No'), () => {
      choose(selected);
      use.focus();
    });
    const hint = add(bar, 'small');
    const status = add(bar, 'div');
    status.setAttribute('role', 'status');
    let type, selected, arrived, pending, cards, headers;
    const news = new Map(); // each tab with its mark
    const active = item => type === 'graffiti' ? copies(prefs.murals, item.id).length > 0 : prefs[type] === item.id;
    const has = item => canUse(item, prefs, item.id === 'apodo' && ranking.name());

    // Hidden stalls and the closed directory need no canvas backing store.
    thumbnails = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        thumbnails.unobserve(target);
        const g = target.getContext('2d');
        if (target.dataset.coin) {
          g.scale(target.width / 512, target.height / 512);
          mint(g, target.dataset.coin);
        } else decorate(g, target.dataset.design);
      }
    });
    function picture(parent, item) {
      const drawing = add(parent, 'canvas');
      drawing.width = drawing.height = 240;
      if (item.type === 'coin') drawing.dataset.coin = item.id;
      else {
        drawing.dataset.design = item.id;
        drawing.className = 'plaster';
      }
      thumbnails.observe(drawing);
    }
    function novelty(parent) {
      const mark = add(parent, 'em', t('Nuevo'));
      mark.className = 'novelty';
      return mark;
    }
    function choose(item) {
      pending = false;
      selected = item;
      // Its preview is on screen: that is having seen it. The preview itself still says so this time.
      arrived = isNew(item, prefs) ? item : null;
      if (arrived) {
        prefs.seen.push(item.id);
        save(prefs);
      }
      refresh();
      status.textContent = name.textContent + '. ' + detail.textContent;
    }
    function refresh() {
      const available = balance(prefs);
      wallet.textContent = t`Estrellas para gastar: ${available}`;
      const anyNew = items => items.some(item => isNew(item, prefs));
      for (const [mark, items] of news) mark.hidden = !anyNew(items);
      for (const { group, badge } of headers) {
        badge.hidden = group.mark.hidden = !anyNew(group.items);
        if (group.summary) {
          const state = !badge.hidden ? t(' · Nuevo') : group.items.some(active) ? t(' · En uso') : '';
          group.summary.textContent = t`${group.items.length} diseños${state}`;
        }
      }
      for (const { card, item, label, mark } of cards) {
        mark.hidden = !isNew(item, prefs);
        const progress = item.need && progressOf(item, prefs);
        const locked = item.need && !has(item);
        const state = designState(item, {
          active: active(item), owned: has(item), available, pending, locked, progress,
          full: type === 'graffiti' && !canAdd(prefs.murals, item.id),
        });
        label.textContent = state.badge;
        if (locked) label.insertAdjacentHTML('afterbegin', LOCK);
        card.setAttribute('aria-pressed', item === selected);
        if (item !== selected) continue;
        if (art.firstChild) thumbnails.unobserve(art.firstChild);
        art.replaceChildren();
        bar.classList.toggle('flight', type === 'trail');
        if (type === 'trail') {
          const film = add(art, 'canvas');
          film.width = film.height = 480;
          film.className = 'plaster';
          playTrail(film, item.id, prefs.coin, matchMedia('(prefers-reduced-motion: reduce)').matches);
        } else picture(art, item);
        name.textContent = item.name + ' · ' + state.badge + (item === arrived ? t(' · Nuevo') : '');
        bar.classList.toggle('historical', type === 'coin' && item.groupId === 'palmera');
        detail.textContent = state.detail;
        use.textContent = state.action;
        use.hidden = !state.action;
        cancel.hidden = !pending;
      }
    }
    function act() {
      const item = selected;
      if (item.need && !has(item)) return;
      let message;
      if (!has(item)) {
        if (!pending) {
          pending = true;
          refresh();
          status.textContent = detail.textContent;
          return;
        }
        message = buy(prefs, item.id) ? t('Compra realizada') : t('No se pudo comprar');
      } else if (type === 'graffiti') {
        const stall = market.querySelector('.street-group:not([inert])');
        const offset = stall.scrollTop;
        return editMural(item, () => {
          refresh();
          stall.scrollTop = offset;
          use.focus({ preventScroll: true });
        });
      } else {
        const remove = type !== 'coin' && active(item);
        prefs[type] = remove ? null : item.id;
        message = remove ? t('Se quitó') : t('En uso');
      }
      pending = false;
      prefs.awards.push(...earned(prefs.awards, { ...prefs, ...wardrobe(prefs), type: 'records' }));
      save(prefs);
      refresh();
      if (use.hidden) $(item.id).focus({ preventScroll: true });
      status.textContent = item.name + ': ' + message + '. ' + wallet.textContent;
    }
    function openCategory(category, items, tab) {
      type = category;
      for (const button of tabs.children) button.setAttribute('aria-pressed', button === tab);
      for (const canvas of market.querySelectorAll('canvas')) thumbnails.unobserve(canvas);
      market.replaceChildren();
      market.onkeydown = null;
      corner.replaceChildren();
      cards = [];
      headers = [];
      const { groups, initial } = stalls(items, active);
      function change(index) {
        visited[type] = index;
        hint.textContent = groups[index].hint;
        const group = groups[index];
        cards = group.cards ??= group.items.map(item => {
          const card = button(group.grid, '', () => choose(item), item.id);
          picture(card, item);
          add(card, 'b', item.name);
          return { card, item, label: add(card, 'strong'), mark: novelty(card) };
        });
        choose(group.items.find(active) ?? group.items[0]);
      }
      function render(section, group, index) {
        const head = add(section, 'div');
        head.className = 'awning';
        add(head, 'h2', group.name);
        add(head, 'span', t`Grupo ${index + 1} de ${groups.length}`);
        headers.push({ group, badge: add(head, 'strong', t('Nuevo')) });
        const grid = add(section, 'div');
        grid.className = 'designs';
        const intro = {
          coin: t('La moneda que tiras. Los diseños no cambian el tiro.'),
          trail: t('El rastro que deja en el aire. Gana estrellas en Retos y con logros.'),
          footprint: t('Elige las huellas que marcan desde dónde tiras.'),
          graffiti: t('Dibujos para tu pared. Ponlos donde quieras en todos los patios.') + (ranking.name() ? '' : t(' Si te pones un apodo en Ranking, también podrás pintarlo.')),
        };
        group.hint = type === 'coin' && group.id === 'palmera'
          ? t('Los dibujos son nuestros; los años son reales.') : intro[type];
        add(section, 'p', group.hint);
        group.grid = grid;
      }
      street(market, groups, {
        corner, initial: visited[type] ?? initial, title: t('Todos los grupos'), label: t('Grupo'), change, render,
        preview(sign, group, full) {
          const album = add(sign, 'div');
          for (const item of group.items.slice(0, full ? 3 : 1)) picture(album, item);
          if (full) group.summary = add(sign, 'small');
          const short = { play: t('Jugando'), feats: t('Hazañas'), aura: t('Anime'), energia: t('Anime'), llama: t('Anime') };
          add(sign, 'span', full ? group.name : short[group.id] ?? group.name);
          if (!full) group.mark = novelty(sign);
        },
      });
    }
    for (const [category, title] of [['coin', t('Monedas')], ['trail', t('Estelas')], ['graffiti', t('Grafitis')], ['footprint', t('Huellas')]]) {
      const items = catalogue(category);
      const tab = button(tabs, '', () => openCategory(category, items, tab), 'show-' + category);
      picture(tab, items[0]);
      add(tab, 'span', title);
      news.set(novelty(tab), items);
    }
    refreshCollection = refresh;
    tabs.firstChild.click();
  }
  function setup(duel, back) {
    page(duel ? t('Duelo') : t('Práctica'), true);
    overGame(back);
    choices.className = 'setup';
    const box = sheet();
    if (!duel) add(box, 'p', t`Sin límite de tiros. Tu récord: ${prefs.best}.`);
    function cards(name, label, options, current) {
      const field = add(box, 'fieldset');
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
    const rival = duel && cards('rival', t('Con quién juegas'), [{ id: '', title: t('Dos personas'), text: t('Por turnos, en este dispositivo.') },
      ...RIVALS.map(r => ({ id: r.id, title: r.name, text: r.text }))], prefs.rival ?? '');
    const yard = cards('place', t('Dónde'), yards.map(([id, y]) => ({ id, title: id === 'estacion' ? t('Estación') : y.name })), 'barrio');
    const goal = duel && cards('length', t('Meta'), [{ id: '5', title: t('Corto · 5 puntos') }, { id: '10', title: t('Largo · 10 puntos') }], '5');
    button(choices, t('Jugar'), () => launch({ yard: yard(), duel, goal: duel && Number(goal()), rival: duel ? rival() || null : null }), 'play');
  }
  const level = (l, friend) => launch({ yard: l.yard, level: l, friend });
  const shots = n => n === 1 ? t('1 tiro') : t`${n} tiros`;
  function invite(friend) {
    page(t('Un amigo te reta'));
    choices.className = 'result';
    image(choices, YARD_IMAGES[friend.level.yard], YARDS[friend.level.yard].name).className = 'view';
    add(choices, 'h2', friend.level.name);
    add(choices, 'p', t`Lo superó en ${shots(friend.used)}. ¿Puedes con menos?`);
    button(choices, t('Aceptar el reto'), () => level(friend.level, friend)).className = 'primary';
  }
  let placeIndex;
  function levels(back, place = placeIndex) {
    page(t('Retos'), true);
    overGame(back);
    choices.className = 'challenges';
    const next = upcoming();
    const groups = yards.map(([id, yard]) => {
      const levels = LEVELS.filter(l => l.yard === id);
      return { id, name: yard.name, levels, score: levels.reduce((sum, l) => sum + (prefs.progress[l.id] || 0), 0) };
    });
    const { track } = street(choices, groups, {
      corner: titleCorner(),
      title: t('Todos los lugares'), label: t('Lugar'),
      initial: groupIndex(groups.length, groups.findIndex(g => g.id === next?.yard), place),
      change: i => { placeIndex = i; },
      preview(sign, group, full) {
        const picture = add(sign, 'span');
        picture.className = 'postcard';
        image(picture, YARD_IMAGES[group.id]);
        add(picture, 'em', t`★ ${group.score} de ${group.levels.length * 3}`);
        add(sign, 'span', !full && group.id === 'estacion' ? t('Estación') : group.name);
      },
      render(place, group, index) {
        const scene = add(place, 'div');
        scene.className = 'scene';
        image(scene, YARD_IMAGES[group.id]);
        const head = add(scene, 'div');
        add(head, 'h2', group.name);
        add(head, 'span', t`Lugar ${index + 1} de ${groups.length} · ★ ${group.score} de ${group.levels.length * 3}`);
        const list = add(place, 'ol');
        group.levels.forEach((l, i) => {
          const li = add(list, 'li');
          for (const columns of [3, 4]) {
            const [column, row] = pathPoint(i, columns);
            li.style.setProperty(`--path-${columns}`, `${row} / ${column}`);
          }
          const item = button(li, '', () => level(l));
          item.disabled = !open(l);
          item.title = l.name;
          const count = prefs.progress[l.id] || 0;
          const number = LEVELS.indexOf(l) + 1;
          add(item, 'b', String(number));
          const badge = add(item, 'span', item.disabled ? '' : stars(count));
          if (item.disabled) badge.innerHTML = LOCK;
          item.setAttribute('aria-label', item.disabled ? t`Reto ${number}. ${l.name}, bloqueado` : t`Reto ${number}. ${l.name}, ${count} de 3 estrellas`);
          if (count) item.className = 'won';
          if (l === next) {
            item.className = 'primary';
            item.setAttribute('aria-current', 'step');
          }
          add(li, 'small', l === next ? t('¡Sigue aquí!') : l.name);
        });
      },
    });
    if (next) button(choices, t`Seguir: reto ${LEVELS.indexOf(next) + 1} · ${next.name}`, () => level(next), 'continue').focus();
    else button(choices, t('Nuevo duelo'), () => setup(true, back), 'continue').focus();
  }
  /** Only a text and the address of the game: nothing about the player leaves the device by itself. */
  const address = location.origin + location.pathname;
  function share(text, url = address, label = t('Compartir')) {
    if (!navigator.share && !navigator.clipboard) return; // neither exists without https
    const corner = titleCorner();
    const status = add(corner, 'span');
    status.setAttribute('role', 'status');
    let timeout;
    const el = button(corner, '', async () => {
      clearTimeout(timeout);
      status.textContent = '';
      try {
        if (navigator.share) await navigator.share({ text, url });
        else {
          await navigator.clipboard.writeText(text + ' ' + url);
          status.textContent = t('Copiado');
        }
      } catch (error) {
        if (error.name !== 'AbortError') status.textContent = t('No se pudo compartir'); // closing the sheet is fine
      }
      timeout = setTimeout(() => { status.textContent = ''; }, 3000);
    }, 'share');
    el.title = label;
    el.setAttribute('aria-label', label);
    el.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 15V3m-5 5 5-5 5 5M5 12v9h14v-9"/></svg>';
  }
  window.addEventListener('storage', event => {
    if ((event.key === rankingKey || event.key === null) && choices.classList.contains('ranking')) leaderboard();
  });

  const rankIndex = {};
  function leaderboard(edit = false, period = 'week', message = '') {
    page(t('Ranking'), true);
    const corner = titleCorner();
    choices.className = 'ranking';
    const box = sheet();
    const name = ranking.name();
    const profile = add(box, 'div');
    profile.className = 'rank-profile';
    let mine;
    if (name) {
      image(profile, coinImage(prefs.coin));
      const who = add(profile, 'div');
      add(who, 'b', name);
      mine = add(who, 'span', t('Buscando tu puesto…'));
    } else add(profile, 'p', t('Ponte un apodo y compite con tus rachas.'));
    const change = button(profile, name ? t('Cambiar apodo') : t('Unirme al ranking'), () => {
      panel(form, input);
    }, 'rank-edit');
    if (!name) change.className = 'primary';
    const form = add(box, 'form');
    form.hidden = true;
    const label = add(form, 'label', t('Tu apodo público'));
    const input = add(label, 'input');
    Object.assign(input, { id: 'nickname', value: name ?? '', autocomplete: 'off', spellcheck: false });
    add(form, 'p', t('Guardamos tu apodo y tus rachas, sin correo. No uses tu nombre completo.'));
    add(form, 'p', t('De 2 a 16 letras o números. Puedes usar espacios, puntos y guiones. Sin insultos ni enlaces.'));
    const actions = add(form, 'div');
    actions.className = 'categories';
    const accept = add(actions, 'button', t('Guardar'));
    accept.className = 'primary';
    button(actions, t('Cancelar'), () => {
      panel(form, change, false);
      input.value = name ?? '';
      feedback.textContent = '';
    }).type = 'button';
    if (name) button(form, t('Borrar mis datos del ranking'), () => {
      if (confirm(t('¿Borrar tu apodo, tus rachas y tu avance del servidor? Conservas el avance de este dispositivo. No se puede deshacer.'))) submit(true);
    }, 'rank-delete').type = 'button';
    const feedback = add(form, 'p');
    feedback.setAttribute('role', 'alert');
    const failure = error => error === 429 ? t('Demasiadas consultas. Espera unos minutos.') : t('Ranking no disponible.');
    async function submit(remove) {
      if (input.readOnly) return;
      input.readOnly = true;
      for (const el of form.querySelectorAll('button')) el.disabled = true;
      const result = await (remove ? ranking.remove() : ranking.save(input.value));
      if (remove && result.ok) {
        for (const key of copies(prefs.murals, 'apodo')) delete prefs.murals[key];
        save(prefs);
      }
      if (!box.isConnected) return;
      if (result.ok || result.error === 401) return leaderboard(false, period);
      input.readOnly = false;
      for (const el of form.querySelectorAll('button')) el.disabled = false;
      const wrong = input.value.trim();
      const odd = wrong.match(/[^a-záéíóúüñ0-9 ._-]/iu)?.[0];
      feedback.textContent = result.error !== 400 ? failure(result.error)
        : wrong.length < 2 || wrong.length > 16 ? t('Tu apodo debe tener de 2 a 16 letras o números.')
          : odd ? t`Tu apodo no puede llevar «${odd}».`
            : t('Ese apodo parece un insulto o un enlace. Prueba con otro.');
      input.focus();
    }
    form.onsubmit = e => { e.preventDefault(); submit(false); };
    function panel(view, focus, open = true) {
      corner.hidden = profile.hidden = tabs.hidden = results.hidden = open;
      view.hidden = !open;
      focus.focus();
    }
    const connect = button(profile, t('Conectar otro dispositivo'), () => panel(devices, name ? devices.querySelector('button') : code), 'rank-connect');
    const notice = add(profile, 'p');
    notice.setAttribute('role', 'status');
    if (message) {
      connect.focus();
      requestAnimationFrame(() => { notice.textContent = message; });
    }
    const devices = add(box, 'form');
    devices.hidden = true;
    devices.className = 'devices';
    const issued = add(devices, 'div');
    issued.setAttribute('role', 'status');
    if (name) {
      const give = button(devices, t('Dame un código'), () => perform('link'));
      give.type = 'button';
      give.className = 'primary';
      devices.prepend(give);
    }
    const code = add(add(devices, 'label', t('Código del otro dispositivo')), 'input');
    Object.assign(code, { id: 'device-code', autocapitalize: 'characters', autocomplete: 'off', spellcheck: false, maxLength: 12, required: true });
    const enter = add(devices, 'button', t('Conectar'));
    if (!name) enter.className = 'primary';
    const problem = add(devices, 'p');
    problem.setAttribute('role', 'alert');
    add(devices, 'p', (name ? '' : t('Para dar un código, primero ponte un apodo en este dispositivo. ')) + t('El que escribe el código toma la personalización del otro. Al conectar, guardamos también tu avance en el servidor. Sin correo.'));
    const controls = add(devices, 'div');
    controls.className = 'categories';
    const done = button(controls, t('Cancelar'), () => {
      code.value = problem.textContent = issued.textContent = '';
      done.textContent = t('Cancelar');
      panel(devices, connect, false);
    });
    done.type = 'button';
    const disconnect = button(controls, t('Desconectar los demás'), () => {
      if (confirm(t('Los demás dispositivos dejarán de usar tu apodo. Conservan su avance.'))) perform('alone');
    });
    disconnect.hidden = !ranking.synced();
    disconnect.type = 'button';
    devices.onsubmit = e => {
      e.preventDefault();
      if (!name || confirm(t('Este dispositivo pasará a usar el apodo y la personalización del otro. Tus rachas y tu avance se juntan. No se puede deshacer.'))) perform('join');
    };
    /** A code on screen goes away as soon as it is of no use. */
    async function watch(shown) {
      const end = Date.now() + 10 * 60000; // it expires without connection too
      const there = () => issued.isConnected && !devices.hidden && issued.querySelector('strong')?.textContent === shown;
      for (;;) {
        await new Promise(resolve => { setTimeout(resolve, 3000); });
        if (!there()) return;
        if (document.hidden) continue;
        const { state = Date.now() > end ? 'expired' : '', error } = await ranking.linked();
        if (!there() || error === 401) return;
        if (state !== 'used' && state !== 'expired') continue;
        issued.replaceChildren();
        add(issued, 'p', state === 'used' ? t('Listo: el otro dispositivo ya está conectado.') : t('El código venció. Pide otro.'));
        if (state === 'used') syncProgress();
        return;
      }
    }
    async function perform(action) {
      if (code.readOnly) return;
      problem.textContent = '';
      code.readOnly = true;
      for (const el of devices.querySelectorAll('button')) el.disabled = true;
      const result = await (action === 'join' ? ranking.join(code.value) : ranking[action]());
      if (!result.error && action === 'join') Object.assign(prefs, giveWay());
      if (!result.error && action !== 'alone') syncProgress();
      if (!box.isConnected) return;
      if (result.error === 401) return leaderboard(false, period);
      code.readOnly = false;
      for (const el of devices.querySelectorAll('button')) el.disabled = false;
      if (result.error) {
        problem.textContent = result.error === 400 ? t('Ese código no sirve. Pide uno nuevo en el otro dispositivo.') : failure(result.error);
        code.focus();
      } else if (result.code) {
        issued.replaceChildren();
        add(issued, 'strong', result.code);
        add(issued, 'p', t('Escríbelo en el otro dispositivo, en Ranking. Sirve una vez y vence en 10 minutos.'));
        disconnect.hidden = false;
        done.textContent = t('Listo');
        watch(result.code);
        issued.scrollIntoView({ block: 'nearest' });
        devices.querySelector('button').focus();
      } else {
        leaderboard(false, period, action === 'join' ? t`Listo: ahora eres ${ranking.name()} aquí también.` : t('Los demás dispositivos se desconectaron.'));
      }
    }
    const tabs = add(box, 'div');
    tabs.className = 'categories';
    const week = button(tabs, t('Esta semana'), () => load('week'), 'rank-week');
    const all = button(tabs, t('Histórico'), () => load('all'), 'rank-all');
    week.title = t('La semana empieza el lunes en Costa Rica.');
    const results = add(box, 'div');
    results.tabIndex = 0;
    results.className = 'standings';
    results.setAttribute('role', 'status');
    const jump = button(profile, t('Ver mi puesto'), null, 'rank-jump');
    let generation = 0;
    async function load(selected) {
      const current = ++generation;
      period = selected;
      week.setAttribute('aria-pressed', period === 'week');
      all.setAttribute('aria-pressed', period === 'all');
      jump.hidden = true;
      corner.replaceChildren();
      results.scrollTop = 0;
      results.textContent = t('Cargando…');
      if (mine) mine.textContent = t('Buscando tu puesto…');
      const { top, me, error } = await ranking.list(period);
      if (!box.isConnected || generation !== current) return;
      if (mine) mine.textContent = error ? t('Tu puesto no está disponible.') : me ? t`Puesto ${me.place} · ${me.wins} en fila` : period === 'week' ? t('Aún sin racha esta semana.') : t('Aún sin rachas.');
      if (error) {
        results.textContent = failure(error);
        button(results, t('Reintentar'), () => {
          if (error === 401) return leaderboard(false, period);
          (period === 'week' ? week : all).focus();
          load(period);
        });
        return;
      }
      if (!top.length) {
        results.replaceChildren();
        podium([]);
        add(results, 'p', t('¡El podio está libre!'));
        if (name) button(results, t('Jugar Racha'), streak, 'rank-play').className = 'primary';
        return;
      }
      results.replaceChildren();
      podium(top.slice(0, 3));
      const groups = rankPages(top, me?.place);
      let pages;
      if (name && me && me.place <= 50) {
        jump.hidden = false;
        jump.onclick = () => {
          const index = groups.findIndex(g => g.mine);
          if (index >= 0) pages?.go(index);
          const row = results.querySelector('.mine');
          if (!row) return;
          row.tabIndex = -1;
          row.focus({ preventScroll: true });
          for (const container of [row.closest('section'), results, box]) {
            if (!container || container.scrollHeight <= container.clientHeight) continue;
            const bounds = container.getBoundingClientRect();
            const target = row.getBoundingClientRect();
            const top = bounds.top + (container.matches('.street-group') ? 50 : 0);
            if (target.top < top || target.bottom > bounds.bottom) {
              const heading = row.closest('section')?.querySelector('.rank-heading');
              const start = heading?.getBoundingClientRect().top ?? target.top;
              const shift = target.top < top ? target.top - top : Math.max(start - bounds.top, target.bottom - bounds.bottom + 8);
              container.scrollTop += shift * container.offsetHeight / bounds.height;
            }
          }
        };
      }
      if (groups.length > 1) {
        pages = street(results, groups, {
          title: t('Puestos del ranking'), label: t('Página'), corner,
          initial: groupIndex(groups.length, 0, rankIndex[period]),
          change: i => { rankIndex[selected] = i; },
          preview(sign, group) {
            add(sign, 'b', group.name);
            if (group.mine) add(sign, 'span', t('Aquí estás'));
          },
          render,
        });
      } else if (groups.length) render(add(results, 'section'), groups[0]);

      function render(section, group) {
        const heading = add(section, 'div', t`Puestos ${group.name}`);
        heading.className = 'rank-heading';
        if (group.mine) add(heading, 'small', t('Aquí estás'));
        const table = add(section, 'table');
        const head = add(add(table, 'thead'), 'tr');
        for (const title of [t('Puesto'), t('Apodo'), t('Racha')]) add(head, 'th', title);
        const body = add(table, 'tbody');
        const entries = me?.place > 50 ? [me, ...group.entries] : group.entries;
        for (const entry of entries) {
          const tr = add(body, 'tr');
          if (entry.place === me?.place) {
            tr.className = 'mine';
            tr.setAttribute('aria-current', 'true');
          }
          for (const value of [entry.place, entry.name, entry.wins]) add(tr, 'td', value);
        }
      }
      function podium(best) {
        const steps = add(results, 'ol');
        steps.className = 'podium';
        for (let i = 0; i < 3; i++) {
          const entry = best[i];
          const step = add(steps, 'li');
          if (entry && entry.place === me?.place) {
            step.className = 'mine';
            step.setAttribute('aria-current', 'true');
          }
          add(step, 'b', entry?.name ?? t('Libre'));
          add(step, 'span', entry ? t`${entry.wins} en fila` : '');
          add(step, 'i', i + 1);
        }
      }
    }
    load(period);
    if (edit) change.click();
  }

  function streakEnd(s, old, standing) {
    page(s.wins > old ? t('¡Nuevo récord!') : t('Fin de la racha'), false, 'streak');
    choices.className = 'result';
    if (s.wins > old) confetti();
    const flame = add(choices, 'p');
    flame.className = 'stars one';
    flame.innerHTML = ICONS.racha;
    add(choices, 'h2', t`${s.wins} en fila`);
    add(choices, 'p', t`Récord anterior: ${old}`);
    const status = add(choices, 'p');
    status.className = 'weekly';
    status.setAttribute('role', 'status');
    const join = !standing && !ranking.name();
    status.textContent = join ? t('Si te unes, contará tu próxima racha, no esta.') : t('Consultando tu puesto…');
    if (!join) Promise.resolve(standing).then(row => {
      status.textContent = row?.pending ? t('Sin conexión. Tu racha se enviará sola cuando vuelvas.')
        : row ? t`Esta semana: puesto ${row.place} · Mejor racha: ${row.wins}` : t('Esta racha no contó para el ranking.');
    });
    button(choices, t('Otra racha'), streak).className = 'primary';
    button(choices, join ? t('Unirme al ranking') : t('Ver ranking'), () => leaderboard(join), 'rank-end');
    if (s.wins) share(s.wins === 1 ? t('Gané una moneda en La Cuarta. ¿Me ganas?') : t`Gané ${s.wins} monedas seguidas en La Cuarta. ¿Me ganas?`);
  }
  function learned() {
    page(t('¡Ya sabes jugar!'), false, 'won');
    choices.className = 'result';
    confetti();
    const medal = add(choices, 'p');
    medal.className = 'stars one';
    image(medal, coinImage(prefs.coin));
    add(choices, 'p', t('Rebota en la pared y toca la moneda o queda a 20 cm o menos. Para afinar, toca la pared antes de jalar.'));
    button(choices, t('Jugar los retos'), () => level(upcoming() ?? LEVELS[0])).className = 'primary';
  }
  function result(run, date, friend, saves) {
    page(run.won ? t('¡Lo lograste!') : t('¡Otro intento!'), false, run.won ? 'won' : 'lost');
    choices.className = 'result';
    if (run.stars === 3) confetti();
    add(choices, 'h2', date ? `${t('Reto del día')} · ${run.level.name}` : run.level.name);
    const rating = add(choices, 'p');
    rating.innerHTML = run.won ? [0,1,2].map(i => i < run.stars ? ICONS.estrella :
      ICONS.estrella.replace('#ffcc36', '#9bb4c6')).join('') : ICONS.practica;
    rating.className = run.won ? 'stars' : 'stars one';
    rating.setAttribute('role', 'img');
    rating.setAttribute('aria-label', t`${run.stars} de 3 estrellas`);
    const note = add(choices, 'p', run.won ? run.used === 1 ? t('¡De un solo tiro!') : t`Con ${run.used} tiros` : run.level.hint);
    if (!run.won) note.className = 'advice';
    if (date) add(choices, 'p', t`${shortDay(date)} · ${days(prefs.daily, date)} · Mejor: ${stars(prefs.daily.last === date ? prefs.daily.stars : 0)}`);
    if (friend) {
      const verdict = !run.won ? t('Vuelve a intentarlo') : run.used < friend.used ? t('¡Le ganaste!') :
        run.used === friend.used ? t('¡Empate!') : t('Necesitaste más tiros');
      add(choices, 'p', t`${verdict} · Tu amigo: ${shots(friend.used)}`);
      if (!saves && run.won) add(choices, 'p', t('No se guardó: el reto sigue bloqueado en tu mapa.'));
    }
    const next = saves && !date && LEVELS[LEVELS.indexOf(run.level) + 1];
    if (saves && !date) {
      const path = add(choices, 'div');
      path.className = 'result-path';
      path.setAttribute('aria-hidden', 'true');
      for (const item of route(run.level)) {
        const point = add(path, 'b');
        add(point, 'span', LEVELS.indexOf(item) + 1);
        if (item === run.level) point.className = 'current';
        if (open(item)) add(point, 'small', '★'.repeat(prefs.progress[item.id] || 0));
        else point.insertAdjacentHTML('beforeend', LOCK);
      }
    }
    if (run.won && saves && !date && !upcoming()) button(choices, t('Nuevo duelo'), () => setup(true));
    else if (run.won && next) add(button(choices, t('Siguiente'), () => level(next)), 'small', retoLabel(next));
    button(choices, date && date !== today() ? t('Reto de hoy') : t('Repetir'), date ? daily : () => level(run.level, friend));
    if (!date && run.won) share(t`Superé «${run.level.name}» en ${shots(run.used)} en La Cuarta. ¿Me ganas?`,
      friendLink(address, run.level, run.used), t('Retar a un amigo'));
    if (date && run.won) share(t`La Cuarta, reto del ${shortDay(date)} «${run.level.name}»: ${stars(run.stars)}. ¿Lo logras?`);
    button(choices, t('Retos'), () => levels());
    const main = choices.querySelector('button');
    main.className = 'primary';
    main.focus();
  }
  function awards() {
    page(t('Tu progreso'), true);
    const { throws, wins, touches, duels } = prefs.counts;
    choices.className = 'progress';
    const tabs = add(choices, 'div');
    tabs.className = 'categories';
    const frame = sheet();
    const box = add(frame, 'div');
    const stars = totalStars(prefs.progress);
    const profile = add(box, 'div');
    profile.className = 'rank-profile';
    image(profile, coinImage(prefs.coin));
    const info = add(profile, 'div');
    add(info, 'b', ranking.name() || t('Tu colección'));
    function bar(parent, value, max, label) {
      const meter = add(parent, 'progress');
      Object.assign(meter, { max, value });
      meter.setAttribute('aria-label', label);
    }
    const max = LEVELS.length * 3;
    add(info, 'span', t`Estrellas de retos: ${stars} de ${max}`);
    bar(info, stars, max, t('Estrellas de retos'));
    add(info, 'span', t`Logros: ${prefs.awards.length} de ${AWARDS.length}`);
    bar(info, prefs.awards.length, AWARDS.length, t('Logros'));
    const places = add(box, 'div');
    places.className = 'yard-stars';
    for (const [id, yard] of yards) {
      const own = LEVELS.filter(l => l.yard === id);
      const row = button(places, '', () => levels(undefined, yards.findIndex(([key]) => key === id)));
      row.title = t`Retos de ${yard.name}`;
      image(row, YARD_IMAGES[id]);
      add(row, 'b', yard.name);
      add(row, 'span', t`★ ${own.reduce((n, l) => n + (prefs.progress[l.id] || 0), 0)} de ${own.length * 3}`);
    }
    const table = add(box, 'dl');
    for (const [label, value] of [
      [t('Tiros'), throws],
      [t('Monedas ganadas'), wins],
      [t('Tiros que ganan'), throws ? Math.round(100 * wins / throws) + ' %' : '–'],
      [t('Toques'), touches],
      [t('Mejor racha'), prefs.streak],
      [t('Récord en Práctica'), prefs.best],
      [t('Días seguidos, mejor'), prefs.daily.best],
      [t('Duelos ganados'), duels],
    ]) {
      const box = add(table, 'div');
      add(box, 'dt', label);
      add(box, 'dd', String(value));
    }
    add(box, 'small', (ranking.synced() ? t('Se juntan entre tus dispositivos.') : t('Se guardan solo en este dispositivo.')) + t(' Los toques y los duelos se cuentan desde diciembre de 2026.'));
    const records = add(frame, 'div');
    box.tabIndex = records.tabIndex = 0;
    const totals = { ...prefs.counts, ...wardrobe(prefs), streak: prefs.streak, days: prefs.daily.best, stars,
      church: LEVELS.filter(l => l.yard === 'iglesia' && prefs.progress[l.id]).length };
    const sorted = nearest(AWARDS, prefs.awards, totals);
    const sections = [
      [t('Resumen'), null],
      [t('Marcas'), sorted.filter(a => ['wins', 'touches', 'duels', 'streak'].includes(a.key))],
      [t('Metas'), sorted.filter(a => a.key && !['wins', 'touches', 'duels', 'streak'].includes(a.key))],
      [t('Hazañas'), sorted.filter(a => !a.key)],
    ];
    function show(tab, items) {
      for (const child of tabs.children) child.setAttribute('aria-pressed', child === tab);
      box.hidden = !!items;
      records.hidden = !items;
      box.scrollTop = records.scrollTop = 0;
      if (!items) return;
      records.replaceChildren();
      add(records, 'h2', t`Logros · ${items.filter(a => a.own).length} de ${items.length}`);
      add(records, 'small', t('Cada logro te da 2 estrellas para gastar en Personalizar.'));
      const list = add(records, 'ul');
      for (const a of items) {
        const card = add(list, 'li');
        const own = a.own;
        card.className = own ? 'own' : '';
        const medal = add(card, 'div');
        medal.className = 'medal';
        if (own) image(medal, PAGE_ICON);
        else medal.innerHTML = LOCK;
        add(card, 'h2', a.name);
        add(card, 'p', a.text);
        add(card, 'strong', own ? a.goal ? t`Conseguido · ${a.goal} de ${a.goal}` : t('Conseguido') : a.goal ? t`${a.now} de ${a.goal}` : t('Pendiente'));
        if (a.goal) bar(card, own ? a.goal : a.now, a.goal, a.name);
      }
    }
    for (const [label, items] of sections) {
      const tab = button(tabs, label, () => show(tab, items));
    }
    tabs.firstChild.click();
  }
  return { collection, levels, setup, index, invite, result, streakEnd, learned, syncCollection: () => refreshCollection?.() };
}
