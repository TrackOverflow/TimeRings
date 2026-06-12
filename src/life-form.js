export function createLifeForm(root, { getConfig, onSubmit }) {
  const modal = root.querySelector('[data-life-modal]');
  const form = root.querySelector('[data-life-form]');
  const birthInput = form.querySelector('[name="birth"]');
  const lifespanInput = form.querySelector('[name="lifespan"]');
  const errorEl = form.querySelector('[data-life-error]');
  const openBtn = root.querySelector('[data-life-open]');
  const cancelBtn = form.querySelector('[data-life-cancel]');

  function open() {
    const cfg = getConfig();
    birthInput.value = cfg?.birth ?? '';
    lifespanInput.value = cfg?.lifespan ?? 80;
    errorEl.textContent = '';
    modal.classList.add('visible');
  }

  function close() {
    modal.classList.remove('visible');
  }

  openBtn?.addEventListener('click', open);
  cancelBtn.addEventListener('click', close);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const result = onSubmit(birthInput.value, lifespanInput.value);
    if (!result.ok) {
      errorEl.textContent = result.error;
      return;
    }
    close();
  });

  return { open, close };
}
