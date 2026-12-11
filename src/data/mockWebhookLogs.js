// Delivery history for the demo webhooks, built from each organization's most recent leads.
import { deliveryRecord } from '../utils/webhooks';

const ok = ms => ({ ok: true, httpStatus: 200, ms, body: { status: 'accepted', id: `crm_${ms.toString(36)}x${(ms * 31).toString(36)}` }, error: null });
const fail = (httpStatus, ms, error) => ({ ok: false, httpStatus, ms, body: httpStatus === 504 ? null : { error: httpStatus === 401 ? 'unauthorized' : 'internal_error' }, error });

// Per webhook: how many recent leads it received, and which positions failed (0 = newest).
const PLAN = {
  wh_sky_crm: { count: 7, pending: [0] },
  wh_sky_call: { count: 4, failed: { 2: [504, 'No response within 8 seconds.'] } },
  wh_vel_erp: { count: 7, failed: { 1: [500, 'The destination returned a server error.'], 4: [500, 'The destination returned a server error.'] }, retried: [5] },
  wh_bp_adm: { count: 5 },
  wh_ad_report: { count: 3, manual: true },
  wh_vel_old: { count: 1, failed: { 0: [404, 'Invalid endpoint. The URL was not found on the destination server.'] }, old: true },
};

export function buildWebhookLogs(webhooks, leads, organizations, now) {
  const out = [];
  for (const w of webhooks) {
    const p = PLAN[w.id];
    if (!p) continue;
    const org = organizations.find(o => o.id === w.orgId);
    const recent = leads.filter(l => l.orgId === w.orgId && (p.old ? now - Date.parse(l.date) > 20 * 86400000 : true)).slice(0, p.count);
    recent.forEach((lead, i) => {
      const at = new Date(Date.parse(lead.date) + 4000 + i * 900).toISOString();
      const ms = 120 + ((i * 97 + w.id.length * 13) % 380);
      const f = p.failed?.[i];
      const pending = p.pending?.includes(i);
      const result = pending ? null : f ? fail(f[0], f[0] === 504 ? w.timeout * 1000 : ms, f[1]) : ok(ms);
      const rec = deliveryRecord({ id: `dlv_${w.id.slice(3)}_${i + 1}`, webhook: w, lead, org, result, at, trigger: p.manual ? 'manual' : 'auto' });
      if (p.retried?.includes(i)) {
        // First attempt failed, the automatic retry a minute later succeeded.
        const first = { attempt: 1, at, httpStatus: 503, ok: false, ms: 10000, error: 'Service unavailable.' };
        const second = { attempt: 2, at: new Date(Date.parse(at) + 60000).toISOString(), httpStatus: 200, ok: true, ms, error: null };
        Object.assign(rec, { attempts: 2, history: [first, second] });
      }
      out.push(rec);
    });
  }
  return out.sort((a, b) => (a.at < b.at ? 1 : -1));
}

