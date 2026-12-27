const preference = 'la-cuarta-lang';
let english;
try {
  if (localStorage.getItem(preference) === 'en') english = (await import('./en.js')).default;
} catch { /* Storage and the English chunk are optional. */ }

export const lang = english ? 'en' : 'es';
export const locale = english ? 'en-US' : 'es-CR';

export function setLang(next) {
  try { localStorage.setItem(preference, next); }
  catch { return; }
  location.reload();
}

export function t(parts, ...values) {
  const plain = typeof parts === 'string';
  const key = plain ? parts : parts.reduce((text, part, i) => `${text}{${i - 1}}${part}`);
  const message = english && Object.hasOwn(english, key) ? english[key] : key;
  return plain ? message : message.replace(/\{(\d+)\}/g, (_, i) => values[i]);
}

export function translatePage(root) {
  document.documentElement.lang = lang;
  if (!english) return;
  const translate = text => text.replace(/\S[\s\S]*\S|\S/, body => t(body.replace(/\s+/g, ' ')));
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node; (node = walker.nextNode());) {
    if (!node.parentElement.matches('script, style, title') && node.data.trim()) node.data = translate(node.data);
  }
  document.title = translate(document.title);
  for (const attr of ['aria-label', 'title', 'alt', 'placeholder', 'content']) {
    const selector = attr === 'content' ? 'meta[name="description"]' : `[${attr}]`;
    for (const el of root.querySelectorAll(selector)) el.setAttribute(attr, translate(el.getAttribute(attr)));
  }
}
