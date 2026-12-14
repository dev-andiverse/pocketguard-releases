import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const html = () => readFileSync(new URL('../manual.html', import.meta.url), 'utf8');

test('manual page exists with one h1 and a contents list', () => {
  const h = html();
  assert.equal((h.match(/<h1\b/g) || []).length, 1);
  assert.match(h, /<nav[^>]*class="toc"/);
});

test('manual covers every feature of the app', () => {
  const h = html();
  for (const id of ['setup', 'main-window', 'record', 'history', 'tracker', 'business', 'budgets', 'summary', 'low-balance', 'menus', 'data']) {
    assert.ok(h.includes(`id="${id}"`), id);
    assert.ok(h.includes(`href="#${id}"`), `toc link ${id}`);
  }
  for (const words of ['Record Income', 'Record Expense', 'Edit Selected', 'Delete Selected', 'Set / Change Budget', 'Clear Budget',
    'Export Summary to Text File', 'Update Low Balance Threshold', 'Export Backup (CSV)', 'Reset Local Data', 'Check for Updates',
    'Save Now', 'Save and Exit', 'Record Allowance Received', 'Save Target', 'Set aside %']) {
    assert.ok(h.includes(words), words);
  }
});

test('every manual screenshot exists, has alt text and a size', () => {
  const h = html();
  const imgs = [...h.matchAll(/<img\b[^>]*>/g)].map(m => m[0]).filter(t => t.includes('assets/manual/'));
  assert.ok(imgs.length >= 14, `found ${imgs.length}`);
  for (const t of imgs) {
    const src = t.match(/src="([^"]+)"/)[1];
    assert.ok(existsSync(new URL('../' + src, import.meta.url)), src);
    assert.match(t, /alt="[^"]{8,}"/, src);
    assert.match(t, /width="\d+" height="\d+"/, src);
    assert.match(t, /loading="lazy"/, src);
  }
});

test('manual makes no third-party requests and links back to the download page', () => {
  const h = html();
  const urls = [...h.matchAll(/(?:src|href)="(https?:[^"]+)"/g)].map(m => m[1]);
  for (const u of urls) assert.ok(u.startsWith('https://github.com/dev-andiverse/pocketguard-releases') || u.startsWith('https://getpocketguard.vercel.app/'), u);
  assert.match(h, /href="\/#install"|href="index.html#install"|href="\/"/);
  assert.match(h, /<link rel="canonical" href="https:\/\/getpocketguard.vercel.app\/manual">/);
});

test('download page links to the manual', () => {
  const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(idx, /href="\/manual"/);
});

test('manual offers the PDF and the PDF exists', () => {
  const h = html();
  assert.match(h, /href="assets\/PocketGuard-User-Manual\.pdf"[^>]*download/);
  const pdf = new URL('../assets/PocketGuard-User-Manual.pdf', import.meta.url);
  assert.ok(existsSync(pdf));
  const head = readFileSync(pdf).subarray(0, 5).toString();
  assert.equal(head, '%PDF-');
});

test('download page has a clickable manual card with the PDF', () => {
  const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(idx, /<a class="mcard"[^>]*href="\/manual"/);
  assert.match(idx, /href="assets\/PocketGuard-User-Manual\.pdf"[^>]*download/);
});

test('manual prints on a light page without the site header', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(css, /@media print\s*\{/);
});
