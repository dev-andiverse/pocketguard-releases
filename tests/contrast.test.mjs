import { test } from 'node:test';
import assert from 'node:assert/strict';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = ([r, g, b]) => {
  const c = [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const blend = (fg, alpha, bg) => fg.map((v, i) => Math.round(v * alpha + bg[i] * (1 - alpha)));

const ink950 = hex('#0B1F1A'), ink900 = hex('#0F2A23'), text = hex('#F8FAFC');
const gold200 = hex('#FDE68A'), gold500 = hex('#F59E0B');

test('body text on the page background', () => assert.ok(ratio(text, ink950) >= 7));
test('muted text on the page background', () => assert.ok(ratio(blend(text, 0.72, ink950), ink950) >= 4.5));
test('muted text on raised cards', () => assert.ok(ratio(blend(text, 0.72, ink900), ink900) >= 4.5));
test('button text on both ends of the gold gradient', () => {
  assert.ok(ratio(ink950, gold200) >= 4.5);
  assert.ok(ratio(ink950, gold500) >= 4.5);
});
test('gold labels on raised cards', () => assert.ok(ratio(gold200, ink900) >= 4.5));
