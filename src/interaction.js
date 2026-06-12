import { DIMENSIONS } from './app-state.js';
import { formatRemaining } from './format.js';

export function createInteraction(root, getState) {
  const tooltip = root.querySelector('[data-tooltip]');
  const tipLabel = tooltip.querySelector('[data-tip-label]');
  const tipValue = tooltip.querySelector('[data-tip-value]');
  const tipSub = tooltip.querySelector('[data-tip-sub]');
  const labels = Object.fromEntries(DIMENSIONS.map(d => [d.key, d.label]));

  let activeKey = null;

  function paint(key) {
    const s = getState()[key];
    if (!s || !s.configured) return false;
    tipLabel.textContent = `${labels[key]} · 剩余`;
    tipValue.textContent = formatRemaining(key, s.remainingMs);
    tipSub.textContent = `已流逝 ${Math.round(s.elapsedRatio * 100)}%`;
    return true;
  }

  function show(key, x, y) {
    if (!paint(key)) return;
    if (activeKey) root.querySelector(`[data-progress="${activeKey}"]`)?.classList.remove('active');
    activeKey = key;
    root.querySelector(`[data-progress="${key}"]`)?.classList.add('active');
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;
    tooltip.classList.add('visible');
  }

  function hide() {
    if (activeKey) root.querySelector(`[data-progress="${activeKey}"]`)?.classList.remove('active');
    activeKey = null;
    tooltip.classList.remove('visible');
  }

  for (const d of DIMENSIONS) {
    const el = root.querySelector(`[data-progress="${d.key}"]`);
    if (!el) continue;
    el.addEventListener('mouseenter', (e) => show(d.key, e.clientX, e.clientY));
    el.addEventListener('mouseleave', () => { if (activeKey === d.key) hide(); });
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (activeKey === d.key) hide();
      else show(d.key, e.clientX, e.clientY);
    });
  }
  document.addEventListener('click', hide);

  function tick() {
    if (activeKey) paint(activeKey);
  }

  return { tick };
}
