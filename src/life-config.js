const STORAGE_KEY = 'time-rings.life';
const MIN_LIFESPAN = 1;
const MAX_LIFESPAN = 130;

export function parseDateInput(str) {
  if (typeof str !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return date;
}

export function validateLifeInput(birthStr, lifespanRaw, now = new Date()) {
  const birth = parseDateInput(birthStr);
  if (!birth) return { ok: false, error: '请填写有效的出生日期' };

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (birth.getTime() > today.getTime()) {
    return { ok: false, error: '出生日期不能晚于今天' };
  }

  const lifespan = Number(lifespanRaw);
  if (!Number.isInteger(lifespan)) {
    return { ok: false, error: '预期寿命必须是整数' };
  }
  if (lifespan < MIN_LIFESPAN || lifespan > MAX_LIFESPAN) {
    return { ok: false, error: `预期寿命需在 ${MIN_LIFESPAN}–${MAX_LIFESPAN} 之间` };
  }

  return { ok: true, value: { birth: birthStr, lifespan } };
}

function defaultStorage() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const probe = '__time_rings_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}

export function loadLifeConfig(storage = defaultStorage()) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const v = validateLifeInput(parsed.birth, parsed.lifespan);
    return v.ok ? v.value : null;
  } catch {
    return null;
  }
}

export function saveLifeConfig(config, storage = defaultStorage()) {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(config));
    return true;
  } catch {
    return false;
  }
}
