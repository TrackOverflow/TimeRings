import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dayCycle, weekCycle, monthCycle, yearCycle, lifeCycle, cycleProgress,
} from '../src/time-cycles.js';

function ymd(d) {
  return [d.getFullYear(), d.getMonth(), d.getDate()];
}

test('dayCycle: 当天 00:00 到次日 00:00', () => {
  const { start, end } = dayCycle(new Date(2026, 5, 12, 14, 30));
  assert.deepEqual(ymd(start), [2026, 5, 12]);
  assert.deepEqual(ymd(end), [2026, 5, 13]);
});

test('weekCycle: 周五归属本周一(6/8)至下周一(6/15)', () => {
  const { start, end } = weekCycle(new Date(2026, 5, 12, 9, 0)); // 2026-06-12 周五
  assert.deepEqual(ymd(start), [2026, 5, 8]);
  assert.deepEqual(ymd(end), [2026, 5, 15]);
  assert.equal(start.getDay(), 1); // 周一
});

test('weekCycle: 周日仍归属同一周(6/8 起)', () => {
  const { start, end } = weekCycle(new Date(2026, 5, 14, 23, 0)); // 2026-06-14 周日
  assert.deepEqual(ymd(start), [2026, 5, 8]);
  assert.deepEqual(ymd(end), [2026, 5, 15]);
});

test('monthCycle: 闰年 2 月起止', () => {
  const { start, end } = monthCycle(new Date(2024, 1, 15));
  assert.deepEqual(ymd(start), [2024, 1, 1]);
  assert.deepEqual(ymd(end), [2024, 2, 1]);
});

test('yearCycle: 闰年起止', () => {
  const { start, end } = yearCycle(new Date(2024, 6, 1));
  assert.deepEqual(ymd(start), [2024, 0, 1]);
  assert.deepEqual(ymd(end), [2025, 0, 1]);
});

test('lifeCycle: 出生日 + 寿命', () => {
  const { start, end } = lifeCycle(new Date(1990, 5, 12), 80);
  assert.deepEqual(ymd(start), [1990, 5, 12]);
  assert.deepEqual(ymd(end), [2070, 5, 12]);
});

test('cycleProgress: 区间中段比例在 0..1 且互补', () => {
  const start = new Date(2026, 0, 1);
  const end = new Date(2027, 0, 1);
  const now = new Date(2026, 6, 2);
  const p = cycleProgress(start, end, now);
  assert.ok(p.remainingRatio > 0 && p.remainingRatio < 1);
  assert.ok(Math.abs(p.elapsedRatio - (1 - p.remainingRatio)) < 1e-9);
  assert.ok(p.remainingMs > 0);
});

test('cycleProgress: 超过终点则钳制为 0', () => {
  const start = new Date(2026, 0, 1);
  const end = new Date(2026, 0, 2);
  const now = new Date(2026, 0, 3);
  const p = cycleProgress(start, end, now);
  assert.equal(p.remainingMs, 0);
  assert.equal(p.remainingRatio, 0);
  assert.equal(p.elapsedRatio, 1);
});
