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
        el.style.strokeDasharray = '0 100';
        el.style.opacity = '0';
        continue;
      }
      el.style.opacity = '1';
      // 填充色表示「已流逝」比例：弧随时间变长，填满即周期结束。
      // 用内联 style 设置 dasharray：其优先级高于 .progress 的 CSS 规则，
      // 否则 SVG 表现属性会被 class 里的 stroke-dasharray 覆盖。
      el.style.strokeDasharray = `${(s.elapsedRatio * 100).toFixed(3)} 100`;
    }

    const day = state.day;
    centerLabel.textContent = '今日 · 剩余';
    centerValue.textContent = formatRemaining('day', day.remainingMs);
    centerSub.textContent = `已流逝 ${Math.round(day.elapsedRatio * 100)}%`;
  }

  return { render };
}
