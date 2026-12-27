import { t } from './i18n.js';
import { LEVELS, isOpen } from './levels.js';

export function rankPages(top, place) {
  const groups = [];
  const end = Math.min(50, top.length);
  for (let i = 3; i < end; i += 10) {
    const last = Math.min(i + 10, end);
    groups.push({ name: t`${i + 1} a ${last}`, entries: top.slice(i, last), mine: place > i && place <= last });
  }
  return groups;
}

export function route(level) {
  const start = Math.max(0, Math.min(LEVELS.indexOf(level) - 1, LEVELS.length - 3));
  return LEVELS.slice(start, start + 3);
}

export function retoLabel(level) {
  return t`Reto ${LEVELS.indexOf(level) + 1}: ${level.name}`;
}

export function continuation(progress) {
  return LEVELS.find((l, i) => isOpen(i, progress) && !progress[l.id])
    ?? LEVELS.find(l => progress[l.id] < 3);
}

export function stalls(items, active) {
  const groupOf = item => item.groupId ?? item.group;
  const ids = new Set(items.map(groupOf));
  const groups = Array.from(ids, id => {
    const members = items.filter(item => groupOf(item) === id);
    return { id, name: members[0].group, items: members };
  });
  return { groups, initial: Math.max(0, groups.findIndex(group => group.items.some(active))) };
}

export function designState(item, { active, owned, available, pending, locked, progress, full }) {
  const mural = item.type === 'graffiti';
  if (item.id === 'apodo' && locked) return { badge: t('Sin apodo'), detail: item.text, action: '' };
  if (locked) {
    const units = { stars: t('Estrellas'), days: t('Días'), streak: t('Monedas') };
    const count = progress?.goal > 1 ? t` ${units[item.need.type]}: ${progress.now} de ${progress.goal}` : '';
    return { badge: t('Por ganar'), detail: item.text + count, action: '' };
  }
  if (!owned) {
    const badge = '★ ' + item.price;
    const price = item.price === 1 ? t('1 estrella') : t`${item.price} estrellas`;
    const missing = item.price - available;
    const note = item.text ? item.text + ' ' : '';
    if (missing > 0) return { badge, detail: note + (missing === 1 ? t('Falta 1 estrella') : t`Faltan ${missing} estrellas`), action: '' };
    return pending ? { badge, detail: note + t`¿Comprar por ${price}?`, action: t('Sí, comprar') }
      : { badge, detail: note + price, action: t('Comprar') };
  }
  const badge = active ? t('En uso') : mural ? t('Tuyo') : t('Tuya');
  if (mural && !active && full) return { badge, detail: t('Pared llena (12)'), action: '' };
  const action = mural ? active ? t('Editar o copiar') : t('Colocar')
    : !active ? t('Usar') : item.type && item.type !== 'coin' ? t('Quitar') : '';
  return { badge, detail: item.id === 'apodo' ? t('Tu firma.') : item.text || '', action };
}

export function nearest(awards, won, totals) {
  const score = a => a.own ? 2 : a.goal ? a.now / a.goal : -1;
  return awards.map(a => ({ ...a, own: won.includes(a.id), now: Math.min(a.goal ?? 0, totals[a.key] ?? 0) }))
    .sort((a, b) => score(b) - score(a));
}
