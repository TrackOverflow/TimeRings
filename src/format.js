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
