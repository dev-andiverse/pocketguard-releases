import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { isWindows, formatSize, pickInstaller, fetchLatest } = require('../script.js');

test('isWindows: Windows desktops, including ARM', () => {
  assert.equal(isWindows('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), true);
  assert.equal(isWindows('Mozilla/5.0 (Windows NT 10.0; ARM64)'), true);
});

test('isWindows: phones, Macs, Linux and iPad desktop mode are not Windows', () => {
  assert.equal(isWindows('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'), false);
  assert.equal(isWindows('Mozilla/5.0 (Linux; Android 14; Pixel 8)'), false);
  assert.equal(isWindows('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'), false);
  assert.equal(isWindows('Mozilla/5.0 (X11; Linux x86_64)'), false);
  assert.equal(isWindows('Macintosh', 'MacIntel'), false);
  assert.equal(isWindows('Mozilla/5.0 (Windows Phone 10.0; Android 6.0.1)'), false);
});

test('formatSize rounds to whole MB', () => {
  assert.equal(formatSize(27713536), '26 MB');
  assert.equal(formatSize(0), '0 MB');
});

test('pickInstaller finds the PocketGuard exe among other assets', () => {
  const release = { tag_name: 'v1.2.0', assets: [
    { name: 'notes.txt', size: 10, browser_download_url: 'https://github.com/n.txt' },
    { name: 'PocketGuard-1.2.0.exe', size: 27713536, browser_download_url: 'https://github.com/x.exe' },
  ] };
  assert.deepEqual(pickInstaller(release), {
    version: 'v1.2.0', url: 'https://github.com/x.exe', size: '26 MB', filename: 'PocketGuard-1.2.0.exe',
  });
});

test('pickInstaller adds the v prefix when the tag has none', () => {
  const r = pickInstaller({ tag_name: '1.2.0', assets: [{ name: 'PocketGuard-1.2.0.exe', size: 1, browser_download_url: 'https://github.com/x.exe' }] });
  assert.equal(r.version, 'v1.2.0');
});

test('pickInstaller returns null without a matching installer', () => {
  assert.equal(pickInstaller({ tag_name: 'v1', assets: [{ name: 'Other.exe' }] }), null);
  assert.equal(pickInstaller(null), null);
  assert.equal(pickInstaller({}), null);
});

test('fetchLatest returns null on a failed response', async () => {
  assert.equal(await fetchLatest(async () => ({ ok: false }), 1000), null);
});

test('fetchLatest returns null on a network error', async () => {
  assert.equal(await fetchLatest(async () => { throw new Error('offline'); }, 1000), null);
});

test('fetchLatest returns null when the request hangs past the timeout', async () => {
  assert.equal(await fetchLatest(() => new Promise(() => {}), 20), null);
});

test('fetchLatest returns null on bad JSON', async () => {
  assert.equal(await fetchLatest(async () => ({ ok: true, json: async () => { throw new SyntaxError('bad'); } }), 1000), null);
});

test('fetchLatest returns the release on success', async () => {
  const r = await fetchLatest(async () => ({ ok: true, json: async () => ({ tag_name: 'v1' }) }), 1000);
  assert.deepEqual(r, { tag_name: 'v1' });
});

test('tabKeyTarget moves with arrow keys and wraps around', () => {
  const { tabKeyTarget } = require('../script.js');
  assert.equal(tabKeyTarget(0, 'ArrowRight', 3), 1);
  assert.equal(tabKeyTarget(2, 'ArrowRight', 3), 0);
  assert.equal(tabKeyTarget(0, 'ArrowLeft', 3), 2);
  assert.equal(tabKeyTarget(1, 'Home', 3), 0);
  assert.equal(tabKeyTarget(1, 'End', 3), 2);
  assert.equal(tabKeyTarget(1, 'Enter', 3), null);
});

test('detectBrowser tells Edge from Chrome', () => {
  const { detectBrowser } = require('../script.js');
  assert.equal(detectBrowser('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0'), 'edge');
  assert.equal(detectBrowser('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'), 'chrome');
  assert.equal(detectBrowser('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0'), 'other');
  assert.equal(detectBrowser('Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 OPR/116.0.0.0'), 'other');
});
