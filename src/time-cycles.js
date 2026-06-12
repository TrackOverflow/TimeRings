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
