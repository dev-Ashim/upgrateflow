// Builds the invoice and payment history from the demo leads, so every amount matches the usage shown elsewhere.
import { computeBill, usageFor } from '../utils/billing';
import { monthKey } from '../utils/dates';

// How many of the latest invoices each organization has not paid yet.
const UNPAID = { org_velocity: 1, org_brightpath: 2, org_northwind: 3 };
const METHODS = ['UPI', 'Card ending 4242 (demo)', 'Net banking', 'Bank transfer'];

export function buildInvoices(db, leads, now) {
  const out = [];
  let seq = 1001;
  for (const org of db.organizations) {
    const sub = db.subscriptions.find(s => s.orgId === org.id);
    if (!sub || sub.status === 'trial') continue;
    const signed = new Date(org.createdAt);
    const months = [];
    for (let back = 5; back >= 1; back--) {
      const start = new Date(new Date(now).getFullYear(), new Date(now).getMonth() - back, 1);
      if (new Date(start.getFullYear(), start.getMonth() + 1, 1) <= signed) continue;
      months.push(start);
    }
    months.forEach((start, i) => {
      const period = monthKey(start);
      const { total, billable } = usageFor(leads, org.id, period);
      const bill = computeBill(db, org.id, billable);
      const issued = new Date(start.getFullYear(), start.getMonth() + 1, 1, 9, 30);
      const due = new Date(issued.getTime() + 14 * 86400000);
      const unpaid = i >= months.length - (UNPAID[org.id] || 0);
      const paidAt = unpaid ? null : new Date(issued.getTime() + (2 + ((seq * 7) % 9)) * 86400000);
      out.push({
        id: `inv_${org.id}_${period}`,
        number: `INV-${period.replace('-', '')}-${seq++}`,
        orgId: org.id,
        period,
        issuedAt: issued.toISOString(),
        dueAt: due.toISOString(),
        leads: total,
        billable,
        lines: [
          { label: `${bill.plan.name} plan, monthly maintenance`, amount: bill.maintenance },
          { label: `${billable} billable leads at ₹${bill.plan.perLead.toFixed(2)}`, amount: bill.usage },
          ...bill.addons.map(a => ({ label: `${a.addon.name}${a.qty > 1 ? ` x ${a.qty}` : ''}`, amount: a.amount })),
        ],
        amount: bill.total,
        status: unpaid ? 'unpaid' : 'paid',
        paidAt: paidAt && paidAt.getTime() < now ? paidAt.toISOString() : null,
        method: unpaid ? null : METHODS[seq % METHODS.length],
        reference: unpaid ? null : `pay_demo_${(seq * 7919).toString(36)}`,
      });
    });
  }
  // An invoice whose payment date would be in the future is still waiting.
  for (const inv of out) if (inv.status === 'paid' && !inv.paidAt) Object.assign(inv, { status: 'unpaid', method: null, reference: null });
  return out.sort((a, b) => (a.issuedAt < b.issuedAt ? 1 : -1));
}
