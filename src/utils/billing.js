// Billing maths. Everything is calculated from the plans, add-ons and subscriptions in state,
// so changing a price in the Super Admin portal changes every bill that uses it.
import { monthKey } from './dates';

export const subscriptionOf = (db, orgId) => db.subscriptions.find(s => s.orgId === orgId) || null;
export const planOf = (db, orgId) => db.plans.find(p => p.id === subscriptionOf(db, orgId)?.planId) || null;

/** [{ addon, qty, amount }] for an organization's subscription. */
export function addonLines(db, orgId) {
  const sub = subscriptionOf(db, orgId);
  if (!sub) return [];
  return sub.addons.map(a => {
    const addon = db.addons.find(x => x.id === a.addonId);
    return addon ? { addon, qty: a.qty, since: a.since, amount: addon.price * a.qty } : null;
  }).filter(Boolean);
}

/** Plan features plus whatever the organization's add-ons unlock. */
export function orgFeatures(db, orgId) {
  const set = new Set(planOf(db, orgId)?.features || []);
  for (const { addon } of addonLines(db, orgId)) if (addon.grants && addon.active) set.add(addon.grants);
  return set;
}

export function seatLimit(db, orgId) {
  const extra = addonLines(db, orgId).filter(l => l.addon.unit === 'user').reduce((s, l) => s + l.qty, 0);
  return (planOf(db, orgId)?.maxUsers || 0) + extra;
}

export const seatsUsed = (db, orgId) => db.users.filter(u => u.status !== 'inactive' && u.memberships.some(m => m.orgId === orgId)).length;

/** Leads collected and billable (duplicates are free) for an organization in a calendar month. */
export function usageFor(leads, orgId, month) {
  const list = leads.filter(l => l.orgId === orgId && monthKey(l.date) === month);
  return { total: list.length, billable: list.filter(l => !l.duplicate).length };
}

/** Total Bill = Monthly Maintenance + (Billable Leads x Price Per Lead) + Add-on Charges */
export function computeBill(db, orgId, billable) {
  const plan = planOf(db, orgId);
  if (!plan) return { plan: null, maintenance: 0, usage: 0, addons: [], addonTotal: 0, total: 0, billable };
  const addons = addonLines(db, orgId);
  const addonTotal = addons.reduce((s, l) => s + l.amount, 0);
  const usage = Math.round(billable * plan.perLead * 100) / 100;
  return { plan, maintenance: plan.monthly, usage, addons, addonTotal, total: plan.monthly + usage + addonTotal, billable };
}

/** Monthly recurring revenue: plan fees plus add-ons of every paying organization. Usage is not recurring. */
export function recurringFor(db, orgId) {
  const sub = subscriptionOf(db, orgId);
  const org = db.organizations.find(o => o.id === orgId);
  if (!sub || !org || org.status !== 'active' || ['trial', 'cancelled', 'suspended'].includes(sub.status)) return 0;
  const bill = computeBill(db, orgId, 0);
  return bill.maintenance + bill.addonTotal;
}
export const mrr = db => db.organizations.reduce((s, o) => s + recurringFor(db, o.id), 0);

export const INVOICE_STATUS = {
  paid: { label: 'Paid', tone: 'success' },
  pending: { label: 'Pending', tone: 'warning' },
  overdue: { label: 'Overdue', tone: 'error' },
};

/** Unpaid invoices become overdue once the due date passes. */
export const invoiceStatus = inv => (inv.status === 'paid' ? 'paid' : Date.parse(inv.dueAt) < Date.now() ? 'overdue' : 'pending');
