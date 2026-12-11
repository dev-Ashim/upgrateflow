import { PLATFORM_KEYS } from '../config/brand';
import { addDays, dayKey, monthKey, rangeBounds, startOfDay } from './dates';

const inRange = (lead, [from, to]) => {
  const t = Date.parse(lead.date);
  return t >= from && t < to;
};

export function countByPlatform(leads) {
  const out = Object.fromEntries(PLATFORM_KEYS.map(k => [k, 0]));
  for (const l of leads) out[l.platform] += 1;
  return out;
}

export function summarize(leads, accounts) {
  const today = dayKey(Date.now());
  const yesterday = dayKey(addDays(Date.now(), -1));
  const todayLeads = leads.filter(l => dayKey(l.date) === today);
  return {
    total: leads.length,
    todayLeads,
    today: todayLeads.length,
    yesterday: leads.filter(l => dayKey(l.date) === yesterday).length,
    connected: accounts.length,
    active: accounts.filter(a => a.status === 'active').length,
    failed: accounts.filter(a => a.status === 'expired' || a.status === 'error').length,
    byPlatform: countByPlatform(leads),
  };
}

/** accountId -> { today, yesterday, total } */
export function accountStats(leads) {
  const today = dayKey(Date.now());
  const yesterday = dayKey(addDays(Date.now(), -1));
  const out = {};
  for (const l of leads) {
    const s = (out[l.accountId] ??= { today: 0, yesterday: 0, total: 0 });
    s.total += 1;
    const k = dayKey(l.date);
    if (k === today) s.today += 1;
    else if (k === yesterday) s.yesterday += 1;
  }
  return out;
}

function bucketed(leads, keys, keyOf) {
  const rows = new Map(keys.map(k => [k.key, { ...k, leads: [] }]));
  for (const l of leads) rows.get(keyOf(l))?.leads.push(l);
  return [...rows.values()];
}

export function dailyBuckets(leads, days) {
  const today = startOfDay(Date.now());
  const keys = Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i - days + 1);
    return { key: dayKey(date), date };
  });
  return bucketed(leads, keys, l => dayKey(l.date));
}

const weekStart = v => {
  const d = startOfDay(v);
  return addDays(d, -((d.getDay() + 6) % 7));
};

export function weeklyBuckets(leads, weeks) {
  const current = weekStart(Date.now());
  const keys = Array.from({ length: weeks }, (_, i) => {
    const date = addDays(current, (i - weeks + 1) * 7);
    return { key: dayKey(date), date };
  });
  return bucketed(leads, keys, l => dayKey(weekStart(l.date)));
}

export function monthlyBuckets(leads, months) {
  const now = new Date();
  const keys = Array.from({ length: months }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() - months + 1 + i, 1);
    return { key: monthKey(date), date };
  });
  return bucketed(leads, keys, l => monthKey(l.date));
}

/** One filter function for the lead table, the export builder and repeat downloads. */
export function filterLeads(leads, f = {}) {
  const bounds = rangeBounds(f.range || 'all', f.from, f.to);
  const q = (f.q || '').trim().toLowerCase();
  const digits = q.replace(/\D/g, '');
  const ids = f.ids ? new Set(f.ids) : null;
  return leads.filter(l =>
    (!ids || ids.has(l.id)) &&
    (!f.platform || f.platform === 'all' || l.platform === f.platform) &&
    (!f.orgId || f.orgId === 'all' || l.orgId === f.orgId) &&
    (!f.accountId || f.accountId === 'all' || l.accountId === f.accountId) &&
    (!f.formId || l.formId === f.formId) &&
    (!f.transfer || f.transfer === 'all' || (f.transfer === 'pending') === !l.transfer) &&
    (!f.status || f.status === 'all' || l.status === f.status) &&
    inRange(l, bounds) &&
    (!q || l.name.toLowerCase().includes(q) || l.email.toLowerCase().includes(q) ||
      (digits.length >= 3 && l.phone.replace(/\D/g, '').includes(digits))));
}
