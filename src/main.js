import { computeState } from './app-state.js';
import { createRenderer } from './render.js';
import { createInteraction } from './interaction.js';
import { createLifeForm } from './life-form.js';
import { loadLifeConfig, saveLifeConfig, validateLifeInput } from './life-config.js';

const root = document.getElementById('app');
const lifeHint = root.querySelector('[data-life-hint]');

let life = loadLifeConfig();
let currentState = computeState(new Date(), life);

const renderer = createRenderer(root);
const interaction = createInteraction(root, () => currentState);

function refreshHint() {
  lifeHint.classList.toggle('hidden', Boolean(life));
}

createLifeForm(root, {
  getConfig: () => life,
  onSubmit: (birth, lifespan) => {
    const result = validateLifeInput(birth, lifespan);
    if (!result.ok) return result;
    saveLifeConfig(result.value);
    life = result.value;
    refreshHint();
    return result;
  },
});

refreshHint();

function loop() {
  currentState = computeState(new Date(), life);
  renderer.render(currentState);
  interaction.tick();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
