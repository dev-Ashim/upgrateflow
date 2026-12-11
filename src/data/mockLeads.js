// Builds about six months of demo leads. The same calendar day always gives the same leads,
// so the list is stable when the page is refreshed.
import { seedAccounts } from './mockAccounts';
import { mockOrganizations, INTERESTS, REQUIREMENTS } from './mockOrganizations';
import { addDays, dayKey, startOfDay, DAY } from '../utils/dates';
import { around, hash, pick, seeded, weighted } from '../utils/random';

const HISTORY_DAYS = 185;
const FIRST = ['Aarav', 'Priya', 'Rahul', 'Sneha', 'Vikram', 'Ananya', 'Karan', 'Pooja', 'Arjun', 'Neha', 'Siddharth', 'Kavya', 'Rohit', 'Isha', 'Manish', 'Divya', 'Nikhil', 'Fatima', 'Imran', 'Joseph', 'Lakshmi', 'Harpreet', 'Aditya', 'Ritu', 'Suresh', 'Tanvi'];
const LAST = ['Sharma', 'Patel', 'Reddy', 'Nair', 'Singh', 'Iyer', 'Mehta', 'Joshi', 'Khan', 'Das', 'Gupta', 'Pillai', 'Shah', 'Fernandes', 'Verma', 'Banerjee', 'Kulkarni', 'Chauhan'];
export const CALL_TIMES = ['Morning (9 AM to 12 PM)', 'Afternoon (12 PM to 4 PM)', 'Evening (4 PM to 8 PM)', 'Any time'];

function statusForAge(rand, age) {
  if (age === 0) return weighted(rand, [['new', 8], ['contacted', 2]]);
  if (age <= 3) return weighted(rand, [['new', 4], ['contacted', 3], ['interested', 1.5], ['followup', 1], ['not_interested', 0.5]]);
  return weighted(rand, [['new', 0.6], ['contacted', 2], ['interested', 1.8], ['followup', 1.4], ['converted', 1.7], ['not_interested', 2.5]]);
}

/** Phone numbers start with 5 so they can never be a real Indian mobile number. */
export function makeLead({ id, account, industry, date, rand, age = 0 }) {
  const first = pick(rand, FIRST);
  const last = pick(rand, LAST);
  const forms = account.sources.flatMap(s => s.forms.filter(f => f.monitored).map(f => ({ ...f, page: s.name })));
  const form = pick(rand, forms.length ? forms : account.sources.flatMap(s => s.forms.map(f => ({ ...f, page: s.name }))));
  const status = statusForAge(rand, age);
  return {
    id,
    name: `${first} ${last}`,
    phone: `+91 5${String(Math.floor(rand() * 10000)).padStart(4, '0')} ${String(Math.floor(rand() * 100000)).padStart(5, '0')}`,
    email: `${first}.${last}${Math.floor(rand() * 90 + 10)}@example.com`.toLowerCase(),
    platform: account.platform,
    accountId: account.id,
    accountName: account.name,
    orgId: account.orgId,
    page: form.page,
    formId: form.id,
    formName: form.name,
    campaign: form.campaign,
    date: date.toISOString(),
    callTime: pick(rand, CALL_TIMES),
    interest: pick(rand, INTERESTS[industry] || INTERESTS.Other),
    requirements: pick(rand, REQUIREMENTS),
    status,
    followUp: status === 'followup' ? dayKey(addDays(Date.now(), Math.floor(rand() * 6) + 1)) : '',
    notes: [],
    duplicate: false,
  };
}

export function buildLeads(nowIso) {
  const now = new Date(nowIso);
  const today = startOfDay(now);
  const industryOf = Object.fromEntries(mockOrganizations.map(o => [o.id, o.industry]));
  const leads = [];
  const lastByAccount = {};

  for (let age = HISTORY_DAYS; age >= 0; age--) {
    const day = addDays(today, -age);
    const key = dayKey(day);
    const weekend = day.getDay() === 0 ? 0.65 : day.getDay() === 6 ? 0.85 : 1.05;
    const growth = 1 - 0.5 * (age / HISTORY_DAYS);
    for (const account of seedAccounts) {
      if (age < account.stopped || age > account.since) continue;
      const rand = seeded(hash(key + account.id));
      const count = age === 0 ? account.today : around(rand, account.weight * growth * weekend);
      // Today's leads must not be in the future, so they are spread over the hours already passed.
      const span = age === 0 ? Math.max(now - today - 60000, 60000) : DAY * 0.6;
      const offset = age === 0 ? 0 : DAY * 0.35;
      for (let i = 0; i < count; i++) {
        const date = new Date(day.getTime() + offset + rand() * span);
        const lead = makeLead({ id: `${key.replaceAll('-', '').slice(2)}-${account.id}-${i + 1}`, account, industry: industryOf[account.orgId], date, rand, age });
        const previous = lastByAccount[account.id];
        if (age > 0 && previous && rand() < 0.03) {
          Object.assign(lead, { name: previous.name, phone: previous.phone, email: previous.email, duplicate: true });
        } else {
          lastByAccount[account.id] = lead;
        }
        leads.push(lead);
      }
    }
  }
  return leads.sort((a, b) => (a.date < b.date ? 1 : -1));
}
