import { LEVELS, isOpen } from './levels.js';

export function rankPages(top, place) {
  const groups = [];
  const end = Math.min(50, top.length);
  for (let i = 3; i < end; i += 10) {
    const last = Math.min(i + 10, end);
    groups.push({ name: `${i + 1} a ${last}`, entries: top.slice(i, last), mine: place > i && place <= last });
  }
  return groups;
}

export function route(level) {
  const start = Math.max(0, Math.min(LEVELS.indexOf(level) - 1, LEVELS.length - 3));
  return LEVELS.slice(start, start + 3);
}

export function retoLabel(level) {
  return `Reto ${LEVELS.indexOf(level) + 1}: ${level.name}`;
}

export function continuation(progress) {
  return LEVELS.find((l, i) => isOpen(i, progress) && !progress[l.id])
    ?? LEVELS.find(l => progress[l.id] < 3);
}

export function stalls(items, active) {
  const groups = Array.from(new Set(items.map(item => item.group)), name => ({
    name, items: items.filter(item => item.group === name),
  }));
  return { groups, initial: Math.max(0, groups.findIndex(group => group.items.some(active))) };
}

export function designState(item, { active, owned, available, pending, locked, progress, full }) {
  const mural = item.type === 'graffiti';
  if (item.id === 'apodo' && locked) return { badge: 'Sin apodo', detail: item.text, action: '' };
  if (locked) {
    const units = { stars: 'Estrellas', days: 'Días', streak: 'Monedas' };
    const count = progress?.goal > 1 ? ` ${units[item.need.type]}: ${progress.now} de ${progress.goal}` : '';
    return { badge: 'Por ganar', detail: item.text + count, action: '' };
  }
  if (!owned) {
    const badge = '★ ' + item.price;
    const price = item.price === 1 ? '1 estrella' : item.price + ' estrellas';
    const missing = item.price - available;
    const note = item.text ? item.text + ' ' : '';
    if (missing > 0) return { badge, detail: note + (missing === 1 ? 'Falta 1 estrella' : 'Faltan ' + missing + ' estrellas'), action: '' };
    return pending ? { badge, detail: note + '¿Comprar por ' + price + '?', action: 'Sí, comprar' }
      : { badge, detail: note + price, action: 'Comprar' };
  }
  const badge = active ? 'En uso' : mural ? 'Tuyo' : 'Tuya';
  if (mural && !active && full) return { badge, detail: 'Pared llena (12)', action: '' };
  const action = mural ? active ? 'Editar o copiar' : 'Colocar'
    : !active ? 'Usar' : item.type && item.type !== 'coin' ? 'Quitar' : '';
  return { badge, detail: item.id === 'apodo' ? 'Tu firma.' : item.text || '', action };
}

export function nearest(awards, won, totals) {
  const score = a => a.own ? 2 : a.goal ? a.now / a.goal : -1;
  return awards.map(a => ({ ...a, own: won.includes(a.id), now: Math.min(a.goal ?? 0, totals[a.key] ?? 0) }))
    .sort((a, b) => score(b) - score(a));
}
