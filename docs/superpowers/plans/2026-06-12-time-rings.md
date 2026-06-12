# 时间五环 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个纯前端单文件静态页面「时间五环」，用同心 SVG 环倒计时呈现一天/一周/一月/一年/一生五个维度，悬停（触屏点击）显示该环剩余信息，极简留白风格。

**Architecture:** 无构建的静态页面。纯逻辑（时间周期计算、格式化、一生配置校验、状态聚合）拆成可被 Node 测试的 ES 模块；DOM 层（渲染、交互、输入浮层、入口 main）单独成文件，浏览器用原生 `<script type="module">` 加载。逻辑模块用 Node 内置 `node:test` 跑单元测试，零运行时依赖、零构建。

**Tech Stack:** HTML + CSS + 原生 ES Module JavaScript；SVG（`stroke-dasharray` + `pathLength`）；localStorage；`requestAnimationFrame`；`node:test` / `node:assert`（仅开发期测试，不随页面发布）。

---

## File Structure

```
Time/
├── index.html              # 页面骨架：SVG 五环 + 中心枢纽 + 浮层卡片 + 一生输入浮层
├── style.css               # 极简留白主题、浮层、模态样式
├── package.json            # { "type": "module" }，test 脚本 = node --test
├── .gitignore              # 忽略 .superpowers/ 与 node 噪声
├── src/
│   ├── time-cycles.js      # 纯函数：各维度周期的 {start,end} 与 cycleProgress
│   ├── format.js           # 纯函数：时长拆分与按维度格式化文案
│   ├── life-config.js      # 出生日期解析/校验 + localStorage 读写（可注入存储）
│   ├── app-state.js        # DIMENSIONS 常量 + computeState(now, life) 纯聚合
│   ├── render.js           # 依据 state 更新 SVG 弧长与中心文字
│   ├── interaction.js      # 悬停/点击唤出浮层卡片 + 实时刷新
│   ├── life-form.js        # 一生输入浮层的打开/关闭/提交
│   └── main.js             # 装配各模块 + requestAnimationFrame 主循环
└── tests/
    ├── time-cycles.test.js
    ├── format.test.js
    ├── life-config.test.js
    └── app-state.test.js
```

职责边界：`src/` 中前四个文件是纯逻辑、有测试；后四个是 DOM 层、靠手动验收。各模块通过明确的数据结构通信，互不依赖内部实现。

---

## Task 0: 项目脚手架

**Files:**
- Create: `package.json`
- Create: `.gitignore`
- Create: `src/` 与 `tests/` 目录（随首个文件自动创建）

- [ ] **Step 1: 写 package.json**

Create `package.json`:

```json
{
  "name": "time-rings",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test"
  }
}
```

- [ ] **Step 2: 写 .gitignore**

Create `.gitignore`:

```gitignore
.superpowers/
node_modules/
.DS_Store
```

- [ ] **Step 3: 验证 node 可用**

Run: `node --version`
Expected: 打印 Node 版本号（v18 以上，支持 `node:test`）。

- [ ] **Step 4: Commit（需用户确认）**

Present the following to the user and wait for approval before running:
```bash
git add package.json .gitignore
git commit -m "chore: scaffold time-rings static project"
```
The user may modify the commit message, approve, or reject. If rejected, skip and continue to the next task.

---

## Task 1: 时间周期计算 `time-cycles.js`

**Files:**
- Create: `src/time-cycles.js`
- Test: `tests/time-cycles.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/time-cycles.test.js`:

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/time-cycles.test.js`
Expected: FAIL，报错类似 `Cannot find module '../src/time-cycles.js'`。

- [ ] **Step 3: Write minimal implementation**

Create `src/time-cycles.js`:

```js
// 各函数接收 `now`（Date），返回 { start: Date, end: Date }，按本地时间计算。

export function dayCycle(now) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return { start, end };
}

export function weekCycle(now) {
  const mondayOffset = (now.getDay() + 6) % 7; // 周一 = 0
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mondayOffset);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
  return { start, end };
}

export function monthCycle(now) {
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return { start, end };
}

export function yearCycle(now) {
  const start = new Date(now.getFullYear(), 0, 1);
  const end = new Date(now.getFullYear() + 1, 0, 1);
  return { start, end };
}

export function lifeCycle(birth, lifespanYears) {
  const start = new Date(birth.getFullYear(), birth.getMonth(), birth.getDate());
  const end = new Date(birth.getFullYear() + lifespanYears, birth.getMonth(), birth.getDate());
  return { start, end };
}

export function cycleProgress(start, end, now) {
  const total = end.getTime() - start.getTime();
  const remainingMs = Math.max(0, end.getTime() - now.getTime());
  const remainingRatio = total > 0 ? Math.min(1, Math.max(0, remainingMs / total)) : 0;
  return { remainingMs, remainingRatio, elapsedRatio: 1 - remainingRatio };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/time-cycles.test.js`
Expected: PASS，8 个测试全部通过。

- [ ] **Step 5: Commit（需用户确认）**

Present the following to the user and wait for approval before running:
```bash
git add src/time-cycles.js tests/time-cycles.test.js
git commit -m "feat(time): add cycle boundary and progress calculations"
```
The user may modify the commit message, approve, or reject. If rejected, skip and continue to the next task.

---

## Task 2: 时长格式化 `format.js`

**Files:**
- Create: `src/format.js`
- Test: `tests/format.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/format.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitDuration, pad2, formatRemaining } from '../src/format.js';

const H = 3600000, M = 60000, S = 1000, D = 86400000;

test('splitDuration: 拆分天/时/分/秒', () => {
  const r = splitDuration(2 * D + 3 * H + 4 * M + 5 * S);
  assert.deepEqual(r, { days: 2, hours: 3, minutes: 4, seconds: 5 });
});

test('pad2: 补零', () => {
  assert.equal(pad2(7), '07');
  assert.equal(pad2(12), '12');
});

test('formatRemaining day: HH:MM:SS', () => {
  assert.equal(formatRemaining('day', 8 * H + 23 * M + 11 * S), '08:23:11');
});

test('formatRemaining week: 天 + 时', () => {
  assert.equal(formatRemaining('week', 2 * D + 5 * H), '2 天 5 时');
});

test('formatRemaining month/year: 仅天', () => {
  assert.equal(formatRemaining('month', 11 * D + 9 * H), '11 天');
  assert.equal(formatRemaining('year', 203 * D), '203 天');
});

test('formatRemaining life: 年 + 天', () => {
  assert.equal(formatRemaining('life', (40 * 365 + 12) * D), '40 年 12 天');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/format.test.js`
Expected: FAIL，`Cannot find module '../src/format.js'`。

- [ ] **Step 3: Write minimal implementation**

Create `src/format.js`:

```js
export function splitDuration(ms) {
  const totalSeconds = Math.floor(Math.max(0, ms) / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
}

export function pad2(n) {
  return String(n).padStart(2, '0');
}

export function formatRemaining(dimension, ms) {
  const d = splitDuration(ms);
  switch (dimension) {
    case 'day':
      return `${pad2(d.hours)}:${pad2(d.minutes)}:${pad2(d.seconds)}`;
    case 'week':
      return `${d.days} 天 ${d.hours} 时`;
    case 'month':
    case 'year':
      return `${d.days} 天`;
    case 'life': {
      const years = Math.floor(d.days / 365);
      const days = d.days % 365;
      return `${years} 年 ${days} 天`;
    }
    default:
      return `${d.days} 天`;
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/format.test.js`
Expected: PASS，6 个测试通过。

- [ ] **Step 5: Commit（需用户确认）**

Present the following to the user and wait for approval before running:
```bash
git add src/format.js tests/format.test.js
git commit -m "feat(format): add duration split and per-dimension formatting"
```
The user may modify the commit message, approve, or reject. If rejected, skip and continue to the next task.

---

## Task 3: 一生配置 `life-config.js`

**Files:**
- Create: `src/life-config.js`
- Test: `tests/life-config.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/life-config.test.js`:

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/life-config.test.js`
Expected: FAIL，`Cannot find module '../src/life-config.js'`。

- [ ] **Step 3: Write minimal implementation**

Create `src/life-config.js`:

```js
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/life-config.test.js`
Expected: PASS，10 个测试通过。

- [ ] **Step 5: Commit（需用户确认）**

Present the following to the user and wait for approval before running:
```bash
git add src/life-config.js tests/life-config.test.js
git commit -m "feat(life): add date parsing, validation and localStorage persistence"
```
The user may modify the commit message, approve, or reject. If rejected, skip and continue to the next task.

---

## Task 4: 状态聚合 `app-state.js`

**Files:**
- Create: `src/app-state.js`
- Test: `tests/app-state.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/app-state.test.js`:

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/app-state.test.js`
Expected: FAIL，`Cannot find module '../src/app-state.js'`。

- [ ] **Step 3: Write minimal implementation**

Create `src/app-state.js`:

```js
import {
  dayCycle, weekCycle, monthCycle, yearCycle, lifeCycle, cycleProgress,
} from './time-cycles.js';
import { parseDateInput } from './life-config.js';

export const DIMENSIONS = [
  { key: 'day',   label: '今日', radius: 40,  color: '#d98c6a' },
  { key: 'week',  label: '本周', radius: 68,  color: '#c9a14a' },
  { key: 'month', label: '本月', radius: 96,  color: '#7a9a7e' },
  { key: 'year',  label: '今年', radius: 124, color: '#5f7d99' },
  { key: 'life',  label: '一生', radius: 152, color: '#7a6f8a' },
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/app-state.test.js`
Expected: PASS，3 个测试通过。

- [ ] **Step 5: 跑全部测试确认无回归**

Run: `npm test`
Expected: 4 个测试文件、合计 27 个测试全部通过。

- [ ] **Step 6: Commit（需用户确认）**

Present the following to the user and wait for approval before running:
```bash
git add src/app-state.js tests/app-state.test.js
git commit -m "feat(state): add DIMENSIONS and per-dimension state aggregation"
```
The user may modify the commit message, approve, or reject. If rejected, skip and continue to the next task.

---

## Task 5: 页面骨架与样式 `index.html` + `style.css`

**Files:**
- Create: `index.html`
- Create: `style.css`

> 本任务为 DOM 结构与样式，无单元测试，靠后续 Task 9 的手动验收清单验证。`data-*` 属性是渲染/交互模块的契约，务必与后续任务一致。

- [ ] **Step 1: 写 index.html**

Create `index.html`:

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>时间五环</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <main id="app" class="app">
    <div class="stage">
      <svg class="rings" viewBox="0 0 360 360" aria-hidden="true">
        <g transform="rotate(-90 180 180)" fill="none" stroke-linecap="round">
          <circle class="track" data-track="day"   cx="180" cy="180" r="40"  />
          <circle class="track" data-track="week"  cx="180" cy="180" r="68"  />
          <circle class="track" data-track="month" cx="180" cy="180" r="96"  />
          <circle class="track" data-track="year"  cx="180" cy="180" r="124" />
          <circle class="track" data-track="life"  cx="180" cy="180" r="152" />

          <circle class="progress" data-progress="day"   cx="180" cy="180" r="40"  pathLength="100" stroke="#d98c6a" />
          <circle class="progress" data-progress="week"  cx="180" cy="180" r="68"  pathLength="100" stroke="#c9a14a" />
          <circle class="progress" data-progress="month" cx="180" cy="180" r="96"  pathLength="100" stroke="#7a9a7e" />
          <circle class="progress" data-progress="year"  cx="180" cy="180" r="124" pathLength="100" stroke="#5f7d99" />
          <circle class="progress" data-progress="life"  cx="180" cy="180" r="152" pathLength="100" stroke="#7a6f8a" />
        </g>
      </svg>

      <div class="hub">
        <div class="hub-label" data-center-label>今日 · 剩余</div>
        <div class="hub-value" data-center-value>--:--:--</div>
        <div class="hub-sub" data-center-sub></div>
      </div>

      <button class="life-hint" data-life-open data-life-hint type="button">
        设置出生日期，点亮你的一生
      </button>
    </div>

    <div class="tooltip" data-tooltip role="status">
      <div class="tip-label" data-tip-label></div>
      <div class="tip-value" data-tip-value></div>
      <div class="tip-sub" data-tip-sub></div>
    </div>

    <div class="modal" data-life-modal>
      <form class="modal-card" data-life-form>
        <h2 class="modal-title">点亮一生</h2>
        <label class="field">
          <span>出生日期</span>
          <input type="date" name="birth" required />
        </label>
        <label class="field">
          <span>预期寿命（岁）</span>
          <input type="number" name="lifespan" min="1" max="130" step="1" value="80" required />
        </label>
        <p class="field-error" data-life-error></p>
        <div class="modal-actions">
          <button type="button" class="btn-ghost" data-life-cancel>取消</button>
          <button type="submit" class="btn-primary">确认</button>
        </div>
      </form>
    </div>
  </main>

  <script type="module" src="src/main.js"></script>
</body>
</html>
```

- [ ] **Step 2: 写 style.css**

Create `style.css`:

```css
:root {
  --bg: #f3f1ec;
  --track: #e3e0d8;
  --ink: #4a4036;
  --muted: #9a8f80;
  --muted-2: #a89c8c;
}

* { box-sizing: border-box; }

html, body {
  margin: 0;
  height: 100%;
  background: var(--bg);
  color: var(--ink);
  font-family: "PingFang SC", "Hiragino Sans GB", system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
}

.app {
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stage {
  position: relative;
  width: min(80vw, 80vh, 560px);
  aspect-ratio: 1 / 1;
}

.rings { width: 100%; height: 100%; display: block; }

.track { stroke: var(--track); stroke-width: 5; }

.progress {
  stroke-width: 6;
  stroke-dasharray: 0 100;
  transition: stroke-dasharray 0.6s ease, stroke-width 0.2s ease, opacity 0.2s ease;
  cursor: pointer;
}
.progress.active { stroke-width: 9; }

.hub {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  pointer-events: none;
}
.hub-label { font-size: 12px; letter-spacing: 3px; color: var(--muted); }
.hub-value { font-size: clamp(28px, 7vw, 44px); font-weight: 300; letter-spacing: 1px; margin: 8px 0; font-variant-numeric: tabular-nums; }
.hub-sub { font-size: 13px; color: var(--muted-2); }

.life-hint {
  position: absolute;
  left: 50%;
  bottom: -44px;
  transform: translateX(-50%);
  border: none;
  background: none;
  color: var(--muted);
  font-size: 13px;
  letter-spacing: 1px;
  cursor: pointer;
  text-decoration: underline dotted;
}
.life-hint.hidden { display: none; }

.tooltip {
  position: fixed;
  top: 0; left: 0;
  transform: translate(12px, 12px);
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(8px);
  border: 1px solid #e3ddd2;
  border-radius: 12px;
  padding: 12px 16px;
  box-shadow: 0 8px 24px rgba(120, 100, 70, 0.15);
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.15s ease;
  z-index: 10;
}
.tooltip.visible { opacity: 1; }
.tip-label { font-size: 11px; letter-spacing: 2px; color: var(--muted-2); }
.tip-value { font-size: 24px; font-weight: 300; margin: 4px 0 2px; font-variant-numeric: tabular-nums; }
.tip-sub { font-size: 12px; color: var(--muted-2); }

.modal {
  position: fixed;
  inset: 0;
  display: none;
  align-items: center;
  justify-content: center;
  background: rgba(60, 50, 40, 0.25);
  backdrop-filter: blur(2px);
  z-index: 20;
}
.modal.visible { display: flex; }

.modal-card {
  background: #fff;
  border-radius: 16px;
  padding: 24px;
  width: min(90vw, 320px);
  box-shadow: 0 16px 48px rgba(80, 60, 40, 0.25);
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.modal-title { margin: 0; font-size: 18px; font-weight: 500; }
.field { display: flex; flex-direction: column; gap: 6px; font-size: 13px; color: var(--muted); }
.field input {
  padding: 8px 10px;
  border: 1px solid #e0d8cc;
  border-radius: 8px;
  font-size: 15px;
  color: var(--ink);
}
.field-error { margin: 0; min-height: 16px; color: #c0573f; font-size: 12px; }
.modal-actions { display: flex; justify-content: flex-end; gap: 10px; }
.btn-ghost, .btn-primary {
  padding: 8px 18px;
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;
  border: 1px solid transparent;
}
.btn-ghost { background: none; border-color: #e0d8cc; color: var(--muted); }
.btn-primary { background: var(--ink); color: #fff; }
```

- [ ] **Step 3: 在浏览器打开确认骨架渲染**

Run: `open index.html`
Expected: 看到五条浅灰轨道环（彩色弧此时为 0 长度即不可见，正常）、中心占位文字 `--:--:--`、底部「设置出生日期」入口。无控制台报错（彩色弧的 dasharray 由 JS 填充，本步未接 JS 属预期）。

- [ ] **Step 4: Commit（需用户确认）**

Present the following to the user and wait for approval before running:
```bash
git add index.html style.css
git commit -m "feat(ui): add page skeleton and minimal theme styles"
```
The user may modify the commit message, approve, or reject. If rejected, skip and continue to the next task.

---

## Task 6: 渲染模块 `render.js`

**Files:**
- Create: `src/render.js`

> DOM 模块，无单元测试。契约：消费 `app-state.js` 的 `state` 与 `DIMENSIONS`，用 `format.js` 的 `formatRemaining`。

- [ ] **Step 1: 写 render.js**

Create `src/render.js`:

```js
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
```

- [ ] **Step 2: 静态校验导入路径**

Run: `node --check src/render.js`
Expected: 无输出（语法正确）。

- [ ] **Step 3: Commit（需用户确认）**

Present the following to the user and wait for approval before running:
```bash
git add src/render.js
git commit -m "feat(render): update ring arcs and center hub from state"
```
The user may modify the commit message, approve, or reject. If rejected, skip and continue to the next task.

---

## Task 7: 交互模块 `interaction.js`

**Files:**
- Create: `src/interaction.js`

> DOM 模块，无单元测试。负责悬停/点击唤出浮层卡片，并在主循环里 `tick()` 实时刷新当前卡片内容。

- [ ] **Step 1: 写 interaction.js**

Create `src/interaction.js`:

```js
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
```

- [ ] **Step 2: 静态校验**

Run: `node --check src/interaction.js`
Expected: 无输出。

- [ ] **Step 3: Commit（需用户确认）**

Present the following to the user and wait for approval before running:
```bash
git add src/interaction.js
git commit -m "feat(interaction): hover/click tooltip with live refresh"
```
The user may modify the commit message, approve, or reject. If rejected, skip and continue to the next task.

---

## Task 8: 一生输入浮层 `life-form.js`

**Files:**
- Create: `src/life-form.js`

> DOM 模块，无单元测试。校验逻辑复用 `life-config.js` 的 `validateLifeInput`（已在 Task 3 测试覆盖）。

- [ ] **Step 1: 写 life-form.js**

Create `src/life-form.js`:

```js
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
```

- [ ] **Step 2: 静态校验**

Run: `node --check src/life-form.js`
Expected: 无输出。

- [ ] **Step 3: Commit（需用户确认）**

Present the following to the user and wait for approval before running:
```bash
git add src/life-form.js
git commit -m "feat(life): add birthday input modal wiring"
```
The user may modify the commit message, approve, or reject. If rejected, skip and continue to the next task.

---

## Task 9: 装配主循环 `main.js` 与手动验收

**Files:**
- Create: `src/main.js`

- [ ] **Step 1: 写 main.js**

Create `src/main.js`:

```js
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
```

- [ ] **Step 2: 静态校验**

Run: `node --check src/main.js`
Expected: 无输出。

- [ ] **Step 3: 跑全部单元测试**

Run: `npm test`
Expected: 4 个测试文件全部通过（合计 27 个测试）。

- [ ] **Step 4: 浏览器手动验收**

Run: `open index.html`

逐项确认：
- [ ] 四条彩色弧（天/周/月/年）出现，弧长各不相同；「一生」环此时只有浅灰轨道（未配置）。
- [ ] 中心「今日 · 剩余」的秒数每秒跳动，`已流逝 X%` 显示合理。
- [ ] 鼠标悬停某条彩色弧：该弧加粗，右上方浮现卡片显示该维度的标签/剩余/已流逝；移开后卡片消失。
- [ ] 悬停时浮层数字随时间实时刷新（盯住「今日」环看秒数跳）。
- [ ] 点击底部「设置出生日期」入口，弹出浮层；填非法值（如出生日期填未来）点确认 → 显示红色错误，不关闭。
- [ ] 填合法值（出生日期 + 寿命 80）点确认 → 浮层关闭、「一生」环点亮出现紫色弧、底部入口消失。
- [ ] 刷新页面后「一生」环仍点亮（localStorage 生效）。
- [ ] 缩小窗口到手机宽度：五环等比缩小居中、不溢出。

- [ ] **Step 5: Commit（需用户确认）**

Present the following to the user and wait for approval before running:
```bash
git add src/main.js
git commit -m "feat(app): wire modules and start animation loop"
```
The user may modify the commit message, approve, or reject. If rejected, skip and continue to the next task.

---

## Self-Review

**1. Spec coverage（逐节核对设计文档）**
- 五环结构/顺序/颜色/倒数到周期结束 → Task 4 `DIMENSIONS` + Task 1 周期函数 ✓
- 周期定义（周一为周首、自然月/年/闰年）→ Task 1 测试覆盖 ✓
- 剩余比例/已流逝百分比/剩余时间 → Task 1 `cycleProgress` + Task 2 `formatRemaining` ✓
- SVG + `pathLength` + `stroke-dasharray` 渲染 → Task 5 骨架 + Task 6 渲染 ✓
- `requestAnimationFrame` 主循环、秒级跳动 → Task 9 `loop` ✓
- 静止中心常驻「今日」、静止环无文字 → Task 6 渲染（环本身无文字）+ Task 5 hub ✓
- 悬停/点击就近浮层卡片、触屏点击 → Task 7（`mouseenter`/`click` 双绑定）✓
- 一生未配置态 + 引导入口 + 输入浮层 + localStorage → Task 3 + Task 5 + Task 8 + Task 9 ✓
- 输入校验（出生日期不晚于今天、寿命 1–130、越界温和处理）→ Task 3 测试覆盖；越界由 `cycleProgress` 钳制为满流逝（Task 1「钳制为 0」测试）✓
- localStorage 不可用/损坏值降级 → Task 3 `defaultStorage`/`loadLifeConfig` 测试覆盖 ✓
- 响应式（`min(vw,vh)` 居中、窄屏缩放）→ Task 5 `.stage` + Task 9 手动验收 ✓
- 模块划分（计算/配置/渲染/交互分离）→ 文件结构一致 ✓
- 测试要点（跨午夜/周/月/年/闰年、输入校验、存储往返）→ Task 1–4 测试 ✓

**2. Placeholder scan:** 无 TBD/TODO；DOM 模块的「无单元测试」均以手动验收清单或 `node --check` 兜底，非占位。

**3. Type consistency:** `DIMENSIONS` 项形如 `{key,label,radius,color}` 全程一致；`computeState` 返回 `state[key] = {configured, remainingMs, remainingRatio, elapsedRatio}`，被 `render.js`/`interaction.js` 按相同字段消费；`validateLifeInput` 返回 `{ok, value|error}` 在 `life-config`/`life-form`/`main` 三处签名一致；`createRenderer/createInteraction/createLifeForm` 的工厂签名与 `main.js` 调用一致；HTML 的 `data-*` 属性与各模块选择器逐一对应。

---

## 备注：越流逝越满 vs 越剩越满

设计采用「剩余弧长」（剩余越多弧越长）。如果实现时观感上更想要「已流逝越多弧越满」的紧迫感，只需在 `render.js` 把 `s.remainingRatio` 换成 `s.elapsedRatio`、并相应调整浮层语义——逻辑层无需改动。此为可选的观感微调，默认按设计文档「剩余」执行。
