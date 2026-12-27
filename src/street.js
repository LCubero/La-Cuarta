import { t } from './i18n.js';
import { songbird } from './art.js';

export function groupIndex(size, initial, remembered) {
  return Math.max(0, Math.min(size - 1, remembered ?? initial));
}

export function pathPoint(i, columns = 3) {
  const row = Math.floor(i / columns);
  return [row % 2 ? columns - i % columns : 1 + i % columns, row + 1];
}

function node(parent, tag, name, text = '') {
  const el = document.createElement(tag);
  el.className = name;
  el.textContent = text;
  parent.append(el);
  return el;
}

function drag(track, settle) {
  let start, moved;
  track.ondragstart = () => false;
  track.onpointerdown = e => {
    moved = false;
    if (e.pointerType === 'mouse' && e.button === 0) {
      start = { x: e.clientX, y: e.clientY, left: track.scrollLeft };
      e.target.setPointerCapture(e.pointerId);
    }
  };
  track.onpointermove = e => {
    if (!start) return;
    const dx = start.x - e.clientX;
    if (!moved && Math.hypot(dx, start.y - e.clientY) <= 6) return;
    moved = true;
    track.classList.add('dragging');
    const left = start.left + dx * track.clientWidth / track.getBoundingClientRect().width;
    track.scrollTo({ left, behavior: 'instant' });
  };
  track.onlostpointercapture = () => {
    if (!start) return;
    start = null;
    track.classList.remove('dragging');
    if (moved) settle?.();
  };
  track.addEventListener('click', e => {
    if (moved && e.detail) e.stopPropagation();
  }, true);
}

export function street(parent, groups, { initial, title, label, corner, preview, render, change }) {
  const root = node(parent, 'div', 'street');
  const nav = node(root, 'nav', 'street-nav');
  const prev = node(nav, 'button', 'step', '‹');
  const cable = node(nav, 'div', 'cable');
  const next = node(nav, 'button', 'step', '›');
  prev.setAttribute('aria-label', t`${label} anterior`);
  next.setAttribute('aria-label', t`${label} siguiente`);
  const all = node(corner, 'button', 'see-all');
  all.title = t('Ver todo');
  all.setAttribute('aria-label', all.title);
  all.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg>';
  node(all, 'span', '', all.title);
  const dialog = node(root, 'dialog', 'directory');
  dialog.setAttribute('aria-label', title);
  node(dialog, 'h2', '', title);
  const close = node(dialog, 'button', '', '×');
  close.setAttribute('aria-label', t('Cerrar'));
  close.onclick = () => dialog.close();
  all.onclick = () => dialog.showModal();
  const grid = node(dialog, 'div', 'street-grid');
  const track = node(root, 'div', 'street-track');
  track.tabIndex = 0;
  const status = node(root, 'span', 'street-status');
  status.setAttribute('role', 'status');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const bird = node(cable, 'span', 'perch');
  bird.innerHTML = songbird();
  const signs = groups.map((group, i) => {
    const section = node(track, 'section', 'street-group');
    section.setAttribute('aria-label', group.name);
    render(section, group, i);
    const sign = node(cable, 'button', 'sign');
    const tile = node(grid, 'button', 'sign');
    preview(sign, group, false);
    preview(tile, group, true);
    sign.onclick = () => go(i);
    tile.onclick = () => { dialog.close(); go(i); };
    return sign;
  });
  let current;
  const last = groups.length - 1;
  const stride = () => last ? (track.scrollWidth - track.clientWidth) / last : 1;
  const nearest = () => groupIndex(groups.length, Math.round(track.scrollLeft / stride()));
  function select(index) {
    if (index === current) return;
    // The bird looks where it goes; before the first hop, towards the longer side.
    bird.classList.toggle('right', current === undefined ? index < last / 2 : index > current);
    current = index;
    prev.disabled = !index;
    next.disabled = index === last;
    signs.forEach((sign, i) => {
      sign.tabIndex = i === index ? 0 : -1;
      sign.setAttribute('aria-pressed', String(i === index));
      grid.children[i].setAttribute('aria-pressed', String(i === index));
      track.children[i].inert = i !== index;
    });
    const sign = signs[index];
    const from = bird.getBoundingClientRect().left;
    const hop = bird.parentElement !== cable && motion.matches;
    bird.getAnimations().forEach(animation => animation.cancel());
    sign.append(bird);
    cable.scrollLeft = sign.offsetLeft - (cable.clientWidth - sign.offsetWidth) / 2;
    if (hop) {
      const dx = (from - bird.getBoundingClientRect().left) * cable.clientWidth / cable.getBoundingClientRect().width;
      bird.animate([
        { translate: `${dx}px 0` }, { translate: `${dx / 2}px -11px` }, { translate: '0 0' },
      ], { duration: 250, easing: 'ease-in-out' });
    }
    status.textContent = t`${groups[index].name}, ${index + 1} de ${groups.length}`;
    change?.(index);
  }
  // During a long glide, keys and announcements follow the destination, not the passing signs.
  let gliding = false;
  let idle;
  function settled() {
    clearTimeout(idle);
    if (gliding && track.clientWidth && nearest() !== current) {
      track.scrollTo({ left: current * stride(), behavior: 'instant' });
    }
    gliding = false;
  }
  function fallback() {
    clearTimeout(idle);
    idle = setTimeout(settled, 180);
  }
  function go(index) {
    const smooth = current !== undefined && motion.matches;
    select(groupIndex(groups.length, index));
    gliding = smooth;
    track.scrollTo({ left: current * stride(), behavior: smooth ? 'smooth' : 'instant' });
    if (smooth) fallback();
  }
  prev.onclick = () => go(current - 1);
  next.onclick = () => go(current + 1);
  track.onscroll = () => {
    if (!track.clientWidth) return;
    if (gliding) fallback();
    else select(nearest());
  };
  track.addEventListener('scrollend', () => {
    if (Math.abs(track.scrollLeft - current * stride()) < 2) settled();
  });
  // A touch during a glide lands on the destination, never on a passing group.
  track.addEventListener('pointerdown', settled, true);
  drag(track, () => go(nearest()));
  drag(cable);
  parent.onkeydown = e => {
    if (dialog.open || e.target.matches('input, textarea, select')) return;
    const to = { Home: 0, End: last, ArrowLeft: current - 1, ArrowRight: current + 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to);
    signs[current].focus({ preventScroll: true });
  };
  let lastWheel = -Infinity;
  root.onwheel = e => {
    if (dialog.open || e.ctrlKey) return;
    const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (!horizontal && e.target.closest('.street-group')?.scrollHeight > track.clientHeight) return;
    const delta = horizontal ? e.deltaX : e.deltaY;
    if (!delta) return;
    e.preventDefault();
    if (e.timeStamp - lastWheel > 180) go(current + Math.sign(delta));
    lastWheel = e.timeStamp;
  };
  go(initial);
  return { go, track };
}
