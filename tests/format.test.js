import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitDuration, pad2, formatRemaining } from '../src/format.js';

const H = 3600000, M = 60000, S = 1000, D = 86400000;

test('splitDuration: 拆分天/时/分/秒', () => {
  const r = splitDuration(2 * D + 3 * H + 4 * M + 5 * S);
  assert.deepEqual(r, { days: 2, hours: 3, minutes: 4, seconds: 5 });
});

test('pad2: 补零', () => {
  assert.equal(pad2(7), '07');
  assert.equal(pad2(12), '12');
});

test('formatRemaining day: HH:MM:SS', () => {
  assert.equal(formatRemaining('day', 8 * H + 23 * M + 11 * S), '08:23:11');
});

test('formatRemaining week: 天 + 时', () => {
  assert.equal(formatRemaining('week', 2 * D + 5 * H), '2 天 5 时');
});

test('formatRemaining month/year: 仅天', () => {
  assert.equal(formatRemaining('month', 11 * D + 9 * H), '11 天');
  assert.equal(formatRemaining('year', 203 * D), '203 天');
});

test('formatRemaining life: 年 + 天', () => {
  assert.equal(formatRemaining('life', (40 * 365 + 12) * D), '40 年 12 天');
});
