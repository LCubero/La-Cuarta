import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

const source = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const files = readdirSync(new URL('.', import.meta.url)).filter(file => file.endsWith('.js') && !file.endsWith('.test.js') && !['en.js', 'i18n.js'].includes(file));
const normalize = text => text.trim().replace(/\s+/g, ' ');
const slots = text => new Set(text.match(/\{\d+\}/g));

function pageKeys(html) {
  const keys = html.replace(/<!--[\s\S]*?-->/g, '').split(/<[^>]+>/).map(normalize).filter(Boolean);
  for (const [, value] of html.matchAll(/(?:aria-label|title|alt|placeholder|name="description" content)="([^"]+)"/g)) keys.push(normalize(value));
  return keys;
}

function scriptKeys(js) {
  return Array.from(js.matchAll(/\bt(?:\('([^']*)'\)|`([^`]*)`)/g), ([, plain, template]) => {
    let n = 0;
    return plain ?? template.replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, () => `{${n++}}`).replaceAll('\\n', '\n');
  });
}

test('English covers exactly the page and script keys with matching slots', async () => {
  const { default: en } = await import('./en.js');
  const used = new Set([...pageKeys(source('index.html')), ...files.flatMap(file => scriptKeys(source(file)))]);
  expect(Object.keys(en).sort()).toEqual([...used].sort());
  for (const key of used) {
    expect(en[key]?.trim(), key).toBeTruthy();
    expect(slots(en[key]), key).toEqual(slots(key));
  }
});

test('Spanish-looking UI literals use t', () => {
  const exceptions = new Set([
    '¡PURA', '¡TUANIS!', // Costa Rican sayings, painted as they are said
    'English', 'Español', // The switch always names its destination in that language.
    'Pulpería La Loma', // Painted shop sign, part of the scenery.
    'AbortError', // Web Share cancellation, not the error message.
    'Beto', 'Don Memo', 'Abuela Luz', // People keep their names.
  ]);
  const misses = [];
  for (const file of files) {
    const code = source(file).replace(/\bt(?:\('[^']*'\)|`[^`]*`)/g, '');
    for (const line of code.split('\n')) {
      if (line.trimStart().startsWith('//')) continue;
      for (const [, , value] of line.matchAll(/(['"`])((?:(?!\1).)*)\1/g)) {
        if (exceptions.has(value)) continue;
        if (file === 'art.js' && value.endsWith('>La Loma</text>')) continue; // Painted shop sign.
        if (file === 'shop.js' && line.startsWith('const classic =')) continue; // Saved design IDs.
        const ui = /textContent|aria-label|\.title\b|fillText|\b(?:say|button|add|page|entry|tile)\(/.test(line);
        const sentence = /[áéíóúüñ¿¡]|\b(?:el|la|los|las|para|del|tiros?|monedas?|estrellas?|retos?|jugar|racha|duelo|inicio|pasos|volver|salir)\b/i;
        const catalog = /^(?:levels|yards|daily|rival|collection|shop|awards)\.js$/.test(file);
        if ((ui || catalog) && /^[A-Z][a-z]/.test(value) || sentence.test(value) && /[áéíóúüñ¿¡ ]/i.test(value)) {
          misses.push(`${file}: ${value}`);
        }
      }
    }
  }
  expect(misses).toEqual([]);
});

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

test('Spanish by default, even without storage', async () => {
  const { t, lang } = await import('./i18n.js');
  expect(lang).toBe('es');
  expect(t`Retos de ${'Barrio'}`).toBe('Retos de Barrio');
});

test('a blocked storage read keeps Spanish; switching saves only the preference and reloads', async () => {
  const setItem = vi.fn();
  const reload = vi.fn();
  vi.stubGlobal('localStorage', { getItem() { throw Error('blocked'); }, setItem });
  vi.stubGlobal('location', { reload });
  const { lang, locale, setLang } = await import('./i18n.js');
  expect([lang, locale]).toEqual(['es', 'es-CR']);
  setLang('en');
  expect(setItem.mock.calls).toEqual([['la-cuarta-lang', 'en']]);
  expect(reload).toHaveBeenCalledOnce();
});

test('a failed English download falls back to Spanish everywhere', async () => {
  vi.stubGlobal('localStorage', { getItem: () => 'en' });
  vi.doMock('./en.js', () => { throw Error('offline'); });
  try {
    const { lang, locale, t } = await import('./i18n.js');
    expect([lang, locale, t('Inicio')]).toEqual(['es', 'es-CR', 'Inicio']);
  } finally { vi.doUnmock('./en.js'); }
});

test('English can reorder slots and fall back', async () => {
  vi.stubGlobal('localStorage', { getItem: () => 'en' });
  const { t, lang } = await import('./i18n.js');
  expect(lang).toBe('en');
  expect(t`Retos de ${'School'}`).toBe('School challenges');
  expect(t`Superé «${'Pairs'}» en ${'3 throws'} en La Cuarta. ¿Me ganas?`).toBe('La Cuarta: 3 throws to beat “Pairs”. Can you top that?');
  expect(t`Missing ${42}`).toBe('Missing 42');
});

test('same progress produces identical saves across languages', async () => {
  async function snapshot(language) {
    vi.resetModules();
    vi.stubGlobal('localStorage', { getItem: () => language });
    const { load, save } = await import('./store.js');
    const { LEVELS } = await import('./levels.js');
    const { AWARDS } = await import('./awards.js');
    const prefs = load({ getItem: () => null });
    prefs.progress[LEVELS[0].id] = 3;
    prefs.awards.push(AWARDS[0].id);
    const setItem = vi.fn();
    save(prefs, { setItem });
    expect(setItem).toHaveBeenCalledOnce();
    return setItem.mock.calls[0];
  }
  expect(await snapshot('en')).toEqual(await snapshot('es'));
});
