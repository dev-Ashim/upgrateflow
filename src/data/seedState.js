import { mockOrganizations } from './mockOrganizations';
import { seedAccounts } from './mockAccounts';
import { mockIntegrations } from './mockIntegrations';
import { buildLeads } from './mockLeads';
import { mockUsers } from './mockUsers';
import { mockRoles } from './mockRoles';
import { mockPlans } from './mockPlans';
import { mockAddons } from './mockAddons';
import { mockSubscriptions } from './mockSubscriptions';
import { buildInvoices } from './mockInvoices';
import { mockWebhooks } from './mockWebhooks';
import { buildWebhookLogs } from './mockWebhookLogs';
import { buildActivity } from './mockActivity';
import { buildAutomationHistory, mockApiIntegrations, mockPods, mockRules } from './mockAutomation';
import { addDays, dayKey, DAY } from '../utils/dates';
import { PLATFORM_KEYS } from '../config/brand';

export const STATE_VERSION = 5;

export function createSeedState() {
  const anchor = new Date().toISOString();
  const now = Date.parse(anchor);
  const ago = mins => new Date(now - mins * 60000).toISOString();
  const daysAgo = d => new Date(now - d * DAY).toISOString();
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

  const organizations = mockOrganizations.map(({ since, ...o }) => ({ ...o, createdAt: daysAgo(since) }));
  const users = mockUsers.map(({ since, active, ...u }) => ({ ...u, createdAt: daysAgo(since), lastActive: active == null ? null : ago(active) }));
  const subscriptions = mockSubscriptions.map(({ since, addons, history, ...s }) => ({
    ...s,
    startedAt: daysAgo(since),
    addons: addons.map(({ since: d, ...a }) => ({ ...a, since: daysAgo(d) })),
    history: history.map(({ ago: d, ...h }) => ({ ...h, at: daysAgo(d) })),
  }));
  const webhooks = mockWebhooks.map(({ since, ...w }) => ({ ...w, createdAt: daysAgo(since) }));
  const base = { organizations, users, plans: mockPlans, addons: mockAddons, subscriptions };
  const apiIntegrations = mockApiIntegrations.map(({ since, used, total, failed, ...a }) => ({ ...a, createdAt: daysAgo(since), lastUsed: used == null ? null : ago(used), totalTransfers: total, failedTransfers: failed }));
  const automationRules = mockRules.map(({ since, triggered, ...r }) => ({ mappingMode: 'integration', mapping: [], ...r, createdAt: daysAgo(since), lastTriggered: triggered == null ? null : ago(triggered) }));
  const { executions, leadTransfers } = buildAutomationHistory(leads, apiIntegrations, mockPods, automationRules, organizations, now);

  return {
    version: STATE_VERSION,
    // Leads older than this were transferred before the demo starts. A number, so it does not move with the date.
    transferCutoff: now - 27 * 3600000,
    transfers,
    anchor,
    ...base,
    roles: mockRoles,
    invoices: buildInvoices(base, leads, now),
    webhooks,
    webhookLogs: buildWebhookLogs(webhooks, leads, organizations, now),
    activity: buildActivity(users, now),
    orgScope: 'org_skyline',
    accounts,
    addedLeads: [],
    deletedLeads: [],
    leadEdits: {},
    integrations: mockIntegrations,
    apiIntegrations,
    pods: mockPods,
    automationRules,
    automationExecutions: executions,
    leadTransfers,
    logs,
    exports: [
      exportSeed('exp_3', leads, now, { minsAgo: 18, orgId: 'org_skyline', user: users[4], days: 1, file: 'skyline_leads_today.csv', name: 'Skyline Realty, today' }),
      exportSeed('exp_2', leads, now, { minsAgo: 60 * 22, orgId: 'org_skyline', user: users[3], days: 7, file: 'skyline_last_7_days.csv', name: 'Skyline Realty, last 7 days' }),
      exportSeed('exp_1', leads, now, { minsAgo: 60 * 9, orgId: 'org_adcraft', user: users[11], days: 7, file: 'adcraft_fitnest_week.csv', name: 'AdCraft Media, last 7 days' }),
    ].sort((a, b) => (a.at < b.at ? 1 : -1)),
    notifications: [
      { id: 'n1', orgId: 'org_velocity', tone: 'error', title: 'Velocity Service Centre cannot sync', body: 'New leads are not arriving. Reconnect the account.', at: ago(60 * 23), read: false, to: '/accounts?status=error', category: 'account' },
      { id: 'n2', orgId: 'org_skyline', tone: 'warning', title: 'Skyline Plots & Land has expired', body: 'Reconnect it to keep collecting leads.', at: ago(60 * 46), read: false, to: '/accounts?status=expired', category: 'account' },
      { id: 'n3', orgId: 'org_velocity', tone: 'warning', title: 'Some leads were not delivered', body: 'Dealer ERP Enquiries returned errors. You can retry from the delivery logs.', at: ago(60 * 5), read: false, to: '/webhook-logs?status=failed', category: 'webhook' },
      { id: 'n4', orgId: 'org_skyline', tone: 'success', title: 'Your export is ready', body: 'Skyline Realty, last 7 days.', at: ago(60 * 22), read: true, to: '/exports', category: 'export' },
      { id: 'n5', orgId: 'org_skyline', tone: 'warning', title: 'A telecalling delivery timed out', body: 'Telecalling Queue did not answer within 8 seconds.', at: ago(60 * 3), read: false, to: '/webhook-logs?status=failed', category: 'webhook' },
      { id: 'n6', orgId: 'org_adcraft', tone: 'success', title: 'FitNest Gyms is connected', body: 'Leads from the client account are arriving.', at: ago(60 * 70), read: true, to: '/accounts', category: 'account' },
      { id: 'n7', orgId: 'org_skyline', tone: 'warning', category: 'transfer', title: 'Manual transfer partially failed', body: 'Channel Partner Portal rejected 2 of 6 leads (duplicate phone number).', at: ago(60 * 20), read: false, to: '/transfers?status=partially_failed' },
      { id: 'n8', orgId: 'org_skyline', tone: 'success', category: 'automation', title: 'Automated transfer completed', body: 'Facebook Auto Transfer sent a lead to Skyline Sales CRM.', at: ago(60 * 2), read: false, to: '/automation-history' },
      { id: 'n9', orgId: 'org_skyline', tone: 'info', category: 'lead', title: '3 new leads received', body: 'From Facebook and Google Ads in the last hour.', at: ago(45), read: true, to: '/leads?range=today' },
      { id: 'n10', orgId: 'org_skyline', tone: 'info', category: 'billing', title: 'Invoice issued', body: 'Your monthly invoice is ready in Usage & billing.', at: ago(60 * 24 * 3), read: true, to: '/billing' },
      { id: 'n11', orgId: 'org_velocity', tone: 'error', category: 'automation', title: 'Automated transfer failed', body: 'All leads to Dealer ERP: the destination returned a server error.', at: ago(60 * 6), read: false, to: '/automation-history?status=failed' },
      { id: 'n12', orgId: 'org_skyline', tone: 'success', category: 'team', title: 'New user added', body: 'A new member joined Skyline Realty.', at: ago(60 * 24 * 5), read: true, to: '/team' },
    ].map(n => ({ archived: false, ...n })),
    // Global integration catalogue, switched on or off by the Super Admin for every organization.
    connectors: {
      ...Object.fromEntries(PLATFORM_KEYS.map(k => [k, { enabled: true }])),
      rest: { enabled: true }, webhook: { enabled: true }, crm: { enabled: true }, erp: { enabled: true }, external: { enabled: true },
    },
    system: { platformName: 'UpgrateFlow', supportEmail: 'support@upgrateflow.demo', defaultPlanId: 'plan_starter', trialDays: 14, maintenance: false, maintenanceText: 'Scheduled maintenance on Sunday, 2:00 to 3:00 AM IST.', webhookMaxRetries: 5, webhookMaxTimeout: 30, allowSignups: true },
    prefs: { newLead: true, connection: true, delivery: true, weekly: false, autoDeliver: false, twoFactor: false },
  };
}

function exportSeed(id, leads, now, { minsAgo, orgId, user, days, file, name }) {
  const from = dayKey(addDays(now, -(days - 1)));
  const at = new Date(now - minsAgo * 60000);
  const count = leads.filter(l => dayKey(l.date) >= from && Date.parse(l.date) <= at.getTime() && l.orgId === orgId).length;
  return {
    id, name, at: at.toISOString(), orgId, fileName: file, format: 'CSV', status: 'completed', count,
    filters: { orgId, range: days === 1 ? 'today' : 'last7' }, fields: null,
    by: user.name, userId: user.id, userEmail: user.email,
  };
}
