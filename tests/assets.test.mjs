import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const path = (p) => new URL('../' + p, import.meta.url);
const pngInfo = (p) => {
  const b = readFileSync(path(p));
  assert.equal(b.toString('latin1', 1, 4), 'PNG', `${p} is a PNG`);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), colorType: b[25] };
};

test('brand files exist', () => {
  for (const f of ['assets/logo-mark.svg', 'assets/logo-mark-light.svg', 'assets/app-icon.svg',
    'favicon.svg', 'favicon-32.png', 'apple-touch-icon.png', 'assets/og-image.png',
    'assets/strive-logo.png', 'tools/og.html', 'tools/export-images.ps1']) {
    assert.ok(existsSync(path(f)), f);
  }
});

test('icon and share image sizes', () => {
  assert.deepEqual([pngInfo('favicon-32.png').w, pngInfo('favicon-32.png').h], [32, 32]);
  assert.deepEqual([pngInfo('apple-touch-icon.png').w, pngInfo('apple-touch-icon.png').h], [180, 180]);
  assert.deepEqual([pngInfo('assets/og-image.png').w, pngInfo('assets/og-image.png').h], [1200, 630]);
});

test('strive logo has a transparent background', () => {
  assert.equal(pngInfo('assets/strive-logo.png').colorType, 6);
});

test('logo marks use brand colors and the right separation stroke', () => {
  const dark = readFileSync(path('assets/logo-mark.svg'), 'utf8');
  for (const c of ['#10B981', '#F59E0B', 'stroke="#0B1F1A"']) assert.ok(dark.includes(c), c);
  const light = readFileSync(path('assets/logo-mark-light.svg'), 'utf8');
  assert.ok(light.includes('stroke="#FFFFFF"'));
  assert.ok(!light.includes('stroke="#0B1F1A"'));
});

test('real app screenshot exists and the page reserves the right shape for it', () => {
  assert.ok(existsSync(path('assets/app-screenshot.webp')), 'webp');
  const { w, h } = pngInfo('assets/app-screenshot.png');
  assert.ok(w >= 1600, `screenshot is ${w}px wide`);
  const html = readFileSync(path('index.html'), 'utf8');
  const img = html.match(/<img src="assets\/app-screenshot\.png"[^>]*>/)[0];
  const aw = Number(img.match(/width="(\d+)"/)[1]);
  const ah = Number(img.match(/height="(\d+)"/)[1]);
  assert.ok(Math.abs(aw / ah - w / h) / (w / h) < 0.01, `img ${aw}x${ah} vs file ${w}x${h}`);
});
