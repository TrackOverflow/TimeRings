import { DIMENSIONS } from './app-state.js';
import { formatRemaining } from './format.js';

export function createRenderer(root) {
  const progressEls = {};
  for (const d of DIMENSIONS) {
    progressEls[d.key] = root.querySelector(`[data-progress="${d.key}"]`);
  }
  const centerLabel = root.querySelector('[data-center-label]');
  const centerValue = root.querySelector('[data-center-value]');
  const centerSub = root.querySelector('[data-center-sub]');

  function render(state) {
    for (const d of DIMENSIONS) {
      const s = state[d.key];
      const el = progressEls[d.key];
      if (!el) continue;
      if (!s.configured) {
        el.setAttribute('stroke-dasharray', '0 100');
        el.style.opacity = '0';
        continue;
      }
      el.style.opacity = '1';
      el.setAttribute('stroke-dasharray', `${(s.remainingRatio * 100).toFixed(3)} 100`);
    }

    const day = state.day;
    centerLabel.textContent = '今日 · 剩余';
    centerValue.textContent = formatRemaining('day', day.remainingMs);
    centerSub.textContent = `已流逝 ${Math.round(day.elapsedRatio * 100)}%`;
  }

  return { render };
}
