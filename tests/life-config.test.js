import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseDateInput, validateLifeInput, loadLifeConfig, saveLifeConfig,
} from '../src/life-config.js';

const NOW = new Date(2026, 5, 12);

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('parseDateInput: 合法日期', () => {
  const d = parseDateInput('1990-06-12');
  assert.deepEqual([d.getFullYear(), d.getMonth(), d.getDate()], [1990, 5, 12]);
});

test('parseDateInput: 非法格式/不存在的日期返回 null', () => {
  assert.equal(parseDateInput('1990/06/12'), null);
  assert.equal(parseDateInput('2026-02-30'), null);
  assert.equal(parseDateInput(''), null);
});

test('validateLifeInput: 合法输入', () => {
  const r = validateLifeInput('1990-06-12', '80', NOW);
  assert.equal(r.ok, true);
  assert.deepEqual(r.value, { birth: '1990-06-12', lifespan: 80 });
});

test('validateLifeInput: 出生日期晚于今天被拒', () => {
  const r = validateLifeInput('2030-01-01', '80', NOW);
  assert.equal(r.ok, false);
  assert.match(r.error, /晚于今天/);
});

test('validateLifeInput: 寿命越界被拒', () => {
  assert.equal(validateLifeInput('1990-06-12', '0', NOW).ok, false);
  assert.equal(validateLifeInput('1990-06-12', '131', NOW).ok, false);
  assert.equal(validateLifeInput('1990-06-12', '7.5', NOW).ok, false);
});

test('validateLifeInput: 空出生日期被拒', () => {
  const r = validateLifeInput('', '80', NOW);
  assert.equal(r.ok, false);
});

test('saveLifeConfig/loadLifeConfig: 往返', () => {
  const storage = fakeStorage();
  assert.equal(saveLifeConfig({ birth: '1990-06-12', lifespan: 80 }, storage), true);
  assert.deepEqual(loadLifeConfig(storage), { birth: '1990-06-12', lifespan: 80 });
});

test('loadLifeConfig: 损坏数据回退 null', () => {
  assert.equal(loadLifeConfig(fakeStorage({ 'time-rings.life': '{bad json' })), null);
  assert.equal(loadLifeConfig(fakeStorage({ 'time-rings.life': '{"birth":"2030-01-01","lifespan":80}' })), null);
});

test('loadLifeConfig: 空存储返回 null', () => {
  assert.equal(loadLifeConfig(fakeStorage()), null);
});
