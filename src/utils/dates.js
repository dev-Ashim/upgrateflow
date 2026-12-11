export const DAY = 86400000;

export function startOfDay(value) {
  const d = new Date(value);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(value, n) {
  const d = new Date(value);
  d.setDate(d.getDate() + n);
  return d;
}

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(value) {
  const d = new Date(value);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const monthKey = value => dayKey(value).slice(0, 7);

export const fmtDate = v => new Date(v).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtDayMonth = v => new Date(v).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
export const fmtTime = v => new Date(v).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
export const fmtDateTime = v => `${fmtDayMonth(v)}, ${fmtTime(v)}`;

export function relTime(value, now = Date.now()) {
  const mins = Math.round((now - new Date(value).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? '1 day ago' : `${days} days ago`;
}

export const DATE_RANGES = [
  { key: 'all', label: 'Any date' },
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'last7', label: 'Last 7 days' },
  { key: 'last30', label: 'Last 30 days' },
  { key: 'month', label: 'This month' },
  { key: 'custom', label: 'Custom range' },
];

/** Returns [from, to) in epoch milliseconds. */
export function rangeBounds(key, from, to) {
  const today = startOfDay(Date.now());
  const tomorrow = addDays(today, 1).getTime();
  if (key === 'today') return [today.getTime(), tomorrow];
  if (key === 'yesterday') return [addDays(today, -1).getTime(), today.getTime()];
  if (key === 'last7') return [addDays(today, -6).getTime(), tomorrow];
  if (key === 'last30') return [addDays(today, -29).getTime(), tomorrow];
  if (key === 'month') return [new Date(today.getFullYear(), today.getMonth(), 1).getTime(), tomorrow];
  if (key === 'custom') {
    return [
      from ? new Date(`${from}T00:00:00`).getTime() : -Infinity,
      to ? addDays(new Date(`${to}T00:00:00`), 1).getTime() : Infinity,
    ];
  }
  return [-Infinity, Infinity];
}
