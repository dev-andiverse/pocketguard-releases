import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const html = () => read('index.html');
const LATEST = 'https://github.com/dev-andiverse/pocketguard-releases/releases/latest';

test('has exactly one h1 with the headline', () => {
  const h = html();
  const h1s = h.match(/<h1[\s\S]*?<\/h1>/g) || [];
  assert.equal(h1s.length, 1);
  const text = h1s[0].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  assert.equal(text, 'Know exactly where your money goes.');
});

test('download links all point at latest release', () => {
  const links = html().match(/<a\b[^>]*\bdata-download\b[^>]*>/g) || [];
  assert.ok(links.length >= 3, `found ${links.length} download links`);
  for (const a of links) assert.match(a, new RegExp(`href="${LATEST}"`));
});

test('has all sections', () => {
  const h = html();
  for (const id of ['top', 'benefits', 'for-you', 'privacy', 'install', 'get']) {
    assert.match(h, new RegExp(`id="${id}"`), id);
  }
});

test('no personal names or class group', () => {
  const h = html();
  for (const w of ['Group 6', 'BSIT', 'Ruizo', 'Serundo', 'Taoy']) assert.ok(!h.includes(w), w);
});

test('sharing meta', () => {
  const h = html();
  assert.match(h, /property="og:title"/);
  assert.match(h, /property="og:description"/);
  assert.match(h, /property="og:image"\s+content="[^"]*assets\/og-image\.png"/);
  assert.match(h, /name="twitter:card"/);
  assert.match(h, /<meta name="description"/);
  assert.match(h, /<link rel="icon"[^>]*href="favicon\.svg"/);
});

test('every img has alt', () => {
  const imgs = html().match(/<img\b[^>]*>/g) || [];
  assert.ok(imgs.length > 0);
  for (const i of imgs) assert.match(i, /\balt="/, i);
});

test('fallback facts present', () => {
  const h = html();
  for (const f of ['v1.0.0', '26 MB', 'Windows 10 &amp; 11', 'PocketGuard-1.0.0.exe']) assert.ok(h.includes(f), f);
});

test('no third-party requests', () => {
  const urls = [...html().matchAll(/\b(?:src|href|srcset)="(http[^"]*)"/g)].map((m) => m[1]);
  for (const u of urls) {
    assert.ok(u.startsWith('https://github.com/dev-andiverse/pocketguard-releases')
      || u.startsWith('https://dev-andiverse.github.io/pocketguard-releases'), u);
  }
});

test('css tokens', () => {
  const css = read('styles.css');
  const tokens = {
    '--emerald-400': '#10B981', '--emerald-800': '#065F46', '--gold-200': '#FDE68A',
    '--gold-500': '#F59E0B', '--ink-950': '#0B1F1A', '--ink-900': '#0F2A23',
    '--line': 'rgba(255,255,255,.10)', '--text': '#F8FAFC',
    '--text-muted': 'rgba(248,250,252,.72)', '--cream': '#F7F5EF',
  };
  for (const [k, v] of Object.entries(tokens)) {
    const escaped = v.replace(/[().]/g, (c) => '\\' + c);
    assert.match(css, new RegExp(k + ':\\s*' + escaped + '\\s*;', 'i'), k);
  }
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
});
