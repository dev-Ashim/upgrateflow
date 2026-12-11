import { mockOrganizations } from './mockOrganizations';
import { seedAccounts } from './mockAccounts';
import { mockIntegrations } from './mockIntegrations';
import { buildLeads } from './mockLeads';
import { addDays, dayKey, DAY } from '../utils/dates';

export function createSeedState() {
  const anchor = new Date().toISOString();
  const now = Date.parse(anchor);
  const ago = mins => new Date(now - mins * 60000).toISOString();
  const leads = buildLeads(anchor);

  const accounts = seedAccounts.map((a, i) => ({
    ...a,
    connectedAt: addDays(now, -a.since).toISOString(),
    lastSync: a.stopped ? new Date(now - a.stopped * DAY + 3600000).toISOString() : ago(2 + ((i * 7) % 18)),
  }));

  const recent = leads.filter(l => now - Date.parse(l.date) < 2 * DAY);
  const today = dayKey(now);
  const logs = [];
  const transfers = {};
  for (const integration of mockIntegrations.filter(i => i.enabled)) {
    const list = recent.filter(l => l.orgId === integration.orgId);
    // The newest half of today's leads has not been sent yet, so it is still Pending.
    const waiting = Math.ceil(list.filter(l => dayKey(l.date) === today).length / 2);
    list.slice(waiting).forEach((lead, i) => {
      const status = i === 0 ? 'pending' : integration.id === 'int_vel' && (i === 2 || i === 6) ? 'failed' : 'delivered';
      logs.push({ id: `log_${integration.id}_${lead.id}`, integrationId: integration.id, leadId: lead.id, leadName: lead.name, orgId: lead.orgId, status, code: status === 'failed' ? 503 : status === 'pending' ? null : 200, at: lead.date });
      if (status === 'delivered') transfers[lead.id] = { method: 'api', to: integration.name, at: lead.date };
    });
  }
  // Skyline's leads were also downloaded as a CSV 22 hours ago.
  for (const l of leads) {
    if (l.orgId === 'org_skyline' && now - Date.parse(l.date) > 22 * 3600000) transfers[l.id] ??= { method: 'csv', to: 'CSV download', at: ago(60 * 22) };
    if (now - Date.parse(l.date) > 27 * 3600000) delete transfers[l.id];
  }
  logs.sort((a, b) => (a.at < b.at ? 1 : -1));

  return {
    version: 3,
    // Leads older than this were transferred before the demo starts. A number, so it does not move with the date.
    transferCutoff: now - 27 * 3600000,
    transfers,
    anchor,
    user: { name: 'Alex Fernandes', email: 'demo@upgrateflow.example', role: 'Workspace owner', phone: '', workspace: 'Upgrate Demo Workspace' },
    organizations: mockOrganizations,
    orgScope: 'all',
    accounts,
    addedLeads: [],
    leadEdits: {},
    integrations: mockIntegrations,
    logs,
    exports: [
      { id: 'exp_2', name: 'Skyline Realty, last 7 days', at: ago(60 * 22), filters: { orgId: 'org_skyline', range: 'last7' }, fields: null, ...seedCount(leads, now, 7, 'org_skyline'), by: 'Alex Fernandes' },
      { id: 'exp_1', name: 'All organizations, last 30 days', at: ago(60 * 27), filters: { range: 'last30' }, fields: null, ...seedCount(leads, now, 30), by: 'Alex Fernandes' },
    ],
    activity: [
      { id: 'act_1', kind: 'sync', text: 'Skyline Realty Ads synced', at: ago(3) },
      { id: 'act_2', kind: 'error', text: 'Velocity Service Centre failed to sync', at: ago(60 * 23) },
      { id: 'act_3', kind: 'expired', text: '@brightpath.academy access expired', at: ago(60 * 46) },
      { id: 'act_4', kind: 'connect', text: 'FitNest Gyms (client) was reconnected', at: ago(60 * 70) },
      { id: 'act_5', kind: 'expired', text: 'Skyline Plots & Land access expired', at: ago(60 * 94) },
    ],
    notifications: [
      { id: 'n1', tone: 'error', title: 'Velocity Service Centre cannot sync', body: 'New leads are not arriving. Reconnect the account.', at: ago(60 * 23), read: false, to: '/accounts?status=error' },
      { id: 'n2', tone: 'warning', title: 'Two accounts need to be reconnected', body: 'Skyline Plots & Land and @brightpath.academy have expired.', at: ago(60 * 46), read: false, to: '/accounts?status=expired' },
      { id: 'n3', tone: 'warning', title: 'Some leads were not delivered', body: 'Velocity Dealer ERP did not respond. You can retry from the logs.', at: ago(60 * 5), read: false, to: '/integrations' },
      { id: 'n4', tone: 'success', title: 'Your export is ready', body: 'Skyline Realty, last 7 days.', at: ago(60 * 22), read: true, to: '/exports' },
    ],
    billing: { rate: 0.5, maintenance: 999 },
    prefs: { newLead: true, connection: true, delivery: true, weekly: false, autoDeliver: false },
  };
}

function seedCount(leads, now, days, orgId) {
  const from = dayKey(addDays(now, -(days - 1)));
  return { count: leads.filter(l => dayKey(l.date) >= from && (!orgId || l.orgId === orgId)).length };
}
