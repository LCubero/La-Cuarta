import { readFileSync, statSync } from 'node:fs';
import { expect, test } from 'vitest';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const meta = name => new RegExp(`<meta (?:property|name)="${name}" content="([^"]+)"`).exec(html)?.[1];

/** Width and height as a JPEG declares them in its frame header. */
function jpegSize(bytes) {
  for (let i = 2; i < bytes.length; i += 2 + bytes.readUInt16BE(i + 2)) {
    if ([0xc0, 0xc1, 0xc2].includes(bytes[i + 1])) return [bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)];
  }
}

test('a shared link shows a title, a text and a large picture', () => {
  for (const name of ['description', 'og:title', 'og:description', 'og:image:alt']) expect(meta(name), name).toBeTruthy();
  expect(meta('og:type')).toBe('website');
  expect(meta('og:url')).toBe('https://l4.ld9.dev/');
  expect(meta('twitter:card')).toBe('summary_large_image');
});

test('the picture exists, has the declared size and is light enough for WhatsApp', () => {
  const address = meta('og:image');
  expect(address).toMatch(/^https:\/\/l4\.ld9\.dev\/[\w-]+\.jpg$/); // the platforms need the whole address
  const file = new URL('./public/' + address.split('/').pop(), import.meta.url);
  expect(jpegSize(readFileSync(file))).toEqual([1200, 630]);
  expect([meta('og:image:width'), meta('og:image:height')]).toEqual(['1200', '630']);
  expect(statSync(file).size).toBeLessThan(300_000);
});
