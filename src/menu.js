import { LEVELS, isOpen } from './levels.js';

export function continuation(progress) {
  return LEVELS.find((l, i) => isOpen(i, progress) && !progress[l.id])
    ?? LEVELS.find(l => progress[l.id] < 3);
}

export function shelves(items) {
  const result = [];
  for (const group of new Set(items.map(item => item.group))) {
    const designs = items.filter(item => item.group === group);
    for (let i = 0; i < designs.length; i += 6) {
      const label = designs.length > 6 ? `${group} · ${1 + i / 6}` : group;
      result.push({ label, items: designs.slice(i, i + 6) });
    }
  }
  return result;
}

export function nearest(awards, won, totals) {
  const score = a => a.own ? 2 : a.goal ? a.now / a.goal : -1;
  return awards.map(a => ({ ...a, own: won.includes(a.id), now: Math.min(a.goal ?? 0, totals[a.key] ?? 0) }))
    .sort((a, b) => score(b) - score(a));
}
