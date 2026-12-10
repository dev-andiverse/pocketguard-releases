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
  assert.match(h, /property="og:image"\s+content="https:\/\/getpocketguard\.vercel\.app\/assets\/og-image\.png"/);
  assert.match(h, /property="og:url"\s+content="https:\/\/getpocketguard\.vercel\.app\/"/);
  assert.match(h, /rel="canonical"\s+href="https:\/\/getpocketguard\.vercel\.app\/"/);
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
      || u.startsWith('https://getpocketguard.vercel.app/'), u);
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

test('tour section has accessible tabs for three real screens', () => {
  const h = html();
  assert.match(h, /id="tour"/);
  assert.match(h, /role="tablist"/);
  const tabs = h.match(/<button\b[^>]*role="tab"[^>]*>/g) || [];
  assert.equal(tabs.length, 3);
  assert.equal(tabs.filter((t) => /aria-selected="true"/.test(t)).length, 1);
  for (const t of tabs) assert.match(t, /aria-controls="[^"]+"/);
  const panels = h.match(/role="tabpanel"/g) || [];
  assert.equal(panels.length, 3);
  for (const img of ['app-screenshot', 'app-budgets', 'app-summary']) assert.ok(h.includes(`assets/${img}.png`), img);
});

test('below-the-fold images load lazily', () => {
  const h = html();
  for (const n of ['app-budgets', 'app-summary']) {
    assert.match(h, new RegExp('<img src="assets/' + n + '\.png"[^>]*loading="lazy"'), n);
  }
});

test('touch targets and motion follow the UI rules', () => {
  const css = read('styles.css');
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /text-wrap:\s*balance/);
  assert.match(css, /scroll-padding-top/);
  assert.match(css, /calc\(var\(--i, 0\) \* 50ms\)/);
});

test('visitor counting uses Vercel Web Analytics from the same site, and says so', () => {
  const h = html();
  assert.match(h, /<script defer src="\/_vercel\/insights\/script\.js"><\/script>/);
  assert.match(h, /window\.va = window\.va \|\| function/);
  assert.match(h, /counts visits anonymously, with no cookies/);
  assert.ok(!/google-analytics|googletagmanager|document\.cookie/.test(h));
});

const installSection = () => {
  const h = html();
  const start = h.indexOf('id="install"');
  return h.slice(start, h.indexOf('</section>', start));
};

test('install guide walks through six numbered steps', () => {
  const s = installSection();
  const steps = s.match(/<li class="istep"/g) || [];
  assert.equal(steps.length, 6);
  for (const words of ['Download', 'Keep', 'Open the installer', 'Run anyway', 'Install', 'Set up']) {
    assert.ok(s.includes(words), words);
  }
});

test('install guide covers both Edge and Chrome download warnings', () => {
  const s = installSection();
  assert.match(s, /Microsoft Edge/);
  assert.match(s, /Google Chrome/);
  assert.match(s, /Keep anyway/);
  assert.match(s, /Ctrl \+ J|Ctrl<\/kbd> \+ <kbd>J/);
});

test('install guide lists what you need before starting', () => {
  const s = installSection();
  for (const need of ['Windows 10 or 11', '64-bit', 'No admin password', 'Java is included']) assert.ok(s.includes(need), need);
});

test('troubleshooting answers the common problems', () => {
  const s = installSection();
  const items = s.match(/<details\b/g) || [];
  assert.ok(items.length >= 6, `found ${items.length}`);
  for (const q of ['Unconfirmed', 'antivirus', 'update', 'uninstall', 'safe']) assert.ok(s.toLowerCase().includes(q.toLowerCase()), q);
  assert.ok(s.includes('%APPDATA%\\PocketGuard'));
});

test('install step 5 names the real installer screens and checkboxes', () => {
  const s = installSection();
  assert.ok(s.includes('Create desktop shortcut(s)'));
  assert.ok(s.includes('Create start menu shortcut(s)'));
  assert.match(s, /Shortcuts/);
  for (const b of ['Next', 'Install', 'Finish']) assert.ok(s.includes(`<b>${b}</b>`), b);
});

test('install step 6 matches the app setup form', () => {
  const s = installSection();
  for (const f of ['PocketGuard Setup', 'Full name', 'I am a', 'Starting balance (PHP)', 'Low balance warning at (PHP)']) {
    assert.ok(s.includes(f), f);
  }
});

test('troubleshooting explains the silent sound when already installed', () => {
  const s = installSection();
  assert.match(s, /just a sound/i);
  assert.match(s, /already installed/i);
});
