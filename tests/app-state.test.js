import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIMENSIONS, computeState } from '../src/app-state.js';

test('DIMENSIONS: 五个维度、从内到外半径递增', () => {
  assert.deepEqual(DIMENSIONS.map(d => d.key), ['day', 'week', 'month', 'year', 'life']);
  const radii = DIMENSIONS.map(d => d.radius);
  for (let i = 1; i < radii.length; i++) assert.ok(radii[i] > radii[i - 1]);
});

test('computeState: 无 life 配置时 life 维度未配置、其余已配置', () => {
  const state = computeState(new Date(2026, 5, 12, 12, 0), null);
  assert.equal(state.life.configured, false);
  for (const key of ['day', 'week', 'month', 'year']) {
    assert.equal(state[key].configured, true);
    assert.ok(state[key].remainingRatio >= 0 && state[key].remainingRatio <= 1);
  }
});

test('computeState: 有 life 配置时 life 维度已配置', () => {
  const state = computeState(new Date(2026, 5, 12, 12, 0), { birth: '1990-06-12', lifespan: 80 });
  assert.equal(state.life.configured, true);
  assert.ok(state.life.remainingRatio > 0 && state.life.remainingRatio < 1);
});
