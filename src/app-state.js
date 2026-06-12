import {
  dayCycle, weekCycle, monthCycle, yearCycle, lifeCycle, cycleProgress,
} from './time-cycles.js';
import { parseDateInput } from './life-config.js';

export const DIMENSIONS = [
  { key: 'day',   label: '今日', radius: 80,  color: '#d98c6a' },
  { key: 'week',  label: '本周', radius: 102, color: '#c9a14a' },
  { key: 'month', label: '本月', radius: 124, color: '#7a9a7e' },
  { key: 'year',  label: '今年', radius: 146, color: '#5f7d99' },
  { key: 'life',  label: '一生', radius: 168, color: '#7a6f8a' },
];

export function computeState(now, life) {
  const cycles = {
    day: dayCycle(now),
    week: weekCycle(now),
    month: monthCycle(now),
    year: yearCycle(now),
    life: null,
  };
  if (life) {
    const birth = parseDateInput(life.birth);
    if (birth) cycles.life = lifeCycle(birth, life.lifespan);
  }

  const state = {};
  for (const { key } of DIMENSIONS) {
    const cycle = cycles[key];
    if (!cycle) {
      state[key] = { configured: false };
      continue;
    }
    state[key] = { configured: true, ...cycleProgress(cycle.start, cycle.end, now) };
  }
  return state;
}
