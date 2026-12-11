import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppContext } from './useApp';
import { useAuth } from '../routes/AuthContext';
import { STATE_VERSION, createSeedState } from '../data/seedState';
import { buildLeads, makeLead } from '../data/mockLeads';
import { mockIp } from '../data/mockActivity';
import { downloadText, leadsToCsv } from '../utils/csv';
import { dayKey, startOfDay } from '../utils/dates';
import { filterLeads } from '../utils/metrics';
import { covers } from '../utils/transfer';
import { orgFeatures } from '../utils/billing';
import { deliveryRecord, simulateResponse } from '../utils/webhooks';
import { mockIntegrations } from '../data/mockIntegrations';
import { PLATFORMS } from '../config/brand';
import { num, plural, uid } from '../utils/format';
import { renderBody, simulateApi } from '../utils/apiIntegrations';
import { buildPayload } from '../utils/webhooks';
import { dueExecutions, leadSource, planExecutions } from '../services/automationEngine';
import { simulateLatency, startScheduler } from '../services/scheduler';

const KEY = 'upgrateflow.portal';
const ISO = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z/g;
const CSV = { method: 'csv', to: 'CSV download' };
// How leads from before the demo starts were transferred.
const EARLIER = Object.fromEntries(mockIntegrations.filter(i => i.enabled).map(i => [i.orgId, { method: 'api', to: i.name }]));
const wait = ms => new Promise(r => setTimeout(r, ms));
const slug = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
// Semicolon CSV for spreadsheet apps in regions that use a comma as the decimal mark. Commas inside quotes are kept.
const toDelimited = (csv, d) => (d === ';' ? csv.replace(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/g, ';') : csv);
const upsert = (list, item) => (list.some(x => x.id === item.id) ? list.map(x => (x.id === item.id ? item : x)) : [item, ...list]);

/** Loads saved state. If it is from an earlier day, its times move forward so the demo stays fresh. */
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    const saved = raw && JSON.parse(raw);
    if (saved?.version !== STATE_VERSION) return createSeedState();
    const gap = startOfDay(Date.now()) - startOfDay(saved.anchor);
    if (gap <= 0) return saved;
    const { leadEdits, transfers, ...rest } = saved;
    const limit = Date.now();
    const shifted = JSON.parse(JSON.stringify(rest).replace(ISO, t => new Date(Math.min(Date.parse(t) + gap, limit)).toISOString()));
    return { ...shifted, leadEdits, transfers, anchor: new Date().toISOString() };
  } catch {
    return createSeedState();
  }
}

export function AppProvider({ children }) {
  const { session } = useAuth();
  const [db, setDb] = useState(load);
  const [toasts, setToasts] = useState([]);
  const [syncing, setSyncing] = useState({});
  const latest = useRef(db);

  useEffect(() => {
    latest.current = db;
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch { /* Storage is full or blocked: the demo still works until refresh. */ }
  }, [db]);

  const patch = useCallback(part => setDb(s => ({ ...s, ...(typeof part === 'function' ? part(s) : part) })), []);

  const toast = useCallback((text, tone = 'success') => {
    const id = uid('t');
    setToasts(t => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3800);
  }, []);

  /* ---------- Who is signed in, and what they may open ---------- */
  const me = db.users.find(u => u.id === session?.userId) || null;
  const isSuper = Boolean(me?.platform);
  const myOrgs = useMemo(() => {
    if (!me) return [];
    if (me.platform) return db.organizations;
    const ids = new Set(me.memberships.map(m => m.orgId));
    return db.organizations.filter(o => ids.has(o.id));
  }, [me, db.organizations]);
  // The active organization must be one this person can open. Otherwise fall back to their first one.
  const scope = myOrgs.some(o => o.id === db.orgScope) ? db.orgScope : myOrgs[0]?.id ?? null;
  const activeOrg = db.organizations.find(o => o.id === scope) || null;
  const membership = me?.memberships.find(m => m.orgId === scope) || null;
  const role = db.roles.find(r => r.id === (isSuper ? me.roleId : membership?.roleId)) || null;
  const perms = useMemo(() => new Set(role?.permissions || []), [role]);
  const can = useCallback(p => isSuper || perms.has(p), [isSuper, perms]);
  const features = useMemo(() => (scope ? orgFeatures(db, scope) : new Set()), [db, scope]);
  const meRef = useRef(me);
  const myOrgIds = useRef(new Set());
  useEffect(() => { myOrgIds.current = new Set(isSuper ? db.organizations.map(o => o.id) : myOrgs.map(o => o.id)); });
  useEffect(() => { meRef.current = me; });

  /* ---------- Audit log: every important action calls this ---------- */
  const logActivity = useCallback((action, module, { orgId = null, status = 'success', target = '', details = null, actor } = {}) => {
    const u = actor === undefined ? meRef.current : actor;
    const entry = { id: uid('act'), at: new Date().toISOString(), action, module, orgId, status, target, details, userId: u?.id ?? null, userName: u?.name ?? 'System', userEmail: u?.email ?? '', ip: u ? mockIp(u.id) : 'internal' };
    patch(s => ({ activity: [entry, ...s.activity].slice(0, 500) }));
  }, [patch]);

  /* ---------- Notifications: one central, organization-aware store (persisted with the rest of the state) ---------- */
  /** category: lead, transfer, automation, webhook, export, account, team, org, billing. tone: success, warning, error, info. */
  const notify = useCallback((orgId, { category, tone = 'info', title, body = '', to = null, details = null }) => {
    if (!orgId) return;
    const n = { id: uid('n'), orgId, category, tone, title, body, to, details, at: new Date().toISOString(), read: false, archived: false };
    patch(s => ({ notifications: [n, ...s.notifications].slice(0, 300) }));
  }, [patch]);

  /** ids: a list, or 'all' for every notification of the organizations this person sees. */
  const markNotifications = useCallback((ids, read = true) => patch(s => ({
    notifications: s.notifications.map(n => ((ids === 'all' ? myOrgIds.current.has(n.orgId) && !n.archived : ids.includes(n.id)) ? { ...n, read } : n)),
  })), [patch]);

  const archiveNotifications = useCallback(ids => patch(s => ({
    notifications: s.notifications.map(n => (ids.includes(n.id) ? { ...n, archived: true, read: true } : n)),
  })), [patch]);

  const leads = useMemo(() => {
    const base = buildLeads(db.anchor);
    const gone = new Set(db.deletedLeads);
    const all = [...db.addedLeads, ...base].filter(l => !gone.has(l.id)).map(l => (db.leadEdits[l.id] ? { ...l, ...db.leadEdits[l.id] } : l));
    for (const [i, l] of all.entries()) {
      const early = Date.parse(l.date) < db.transferCutoff ? EARLIER[l.orgId] || CSV : null;
      all[i] = { ...l, transfer: l.id in db.transfers ? db.transfers[l.id] : early };
    }
    return all.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [db.anchor, db.addedLeads, db.deletedLeads, db.leadEdits, db.transfers, db.transferCutoff]);

  const leadsRef = useRef(leads);
  useEffect(() => { leadsRef.current = leads; });
  // Lets functions defined early (addLeads, updateLeads) reach the automation engine defined further down.
  const engine = useRef({});

  const orgName = useCallback(id => db.organizations.find(o => o.id === id)?.name ?? 'Unassigned', [db.organizations]);
  const userName = useCallback(id => db.users.find(u => u.id === id)?.name ?? 'Removed user', [db.users]);

  /* ---------- CRM / ERP delivery (simulated) ---------- */
  /** info null moves the leads back to Pending. */
  const markTransferred = useCallback((ids, info) => patch(s => ({
    transfers: { ...s.transfers, ...Object.fromEntries(ids.map(id => [id, info])) },
  })), [patch]);

  /** Finishes a simulated delivery. An address containing "fail" or "error" fails, like the connection test. */
  const settle = useCallback(async (entries, integration) => {
    await wait(1600);
    const ok = Boolean(integration) && !/fail|error/i.test(integration.url);
    const ids = new Set(entries.map(e => e.id));
    patch(s => ({ logs: s.logs.map(l => (ids.has(l.id) ? { ...l, status: ok ? 'delivered' : 'failed', code: ok ? 200 : 503 } : l)) }));
    if (ok) markTransferred(entries.map(e => e.leadId), { method: 'api', to: integration.name, at: new Date().toISOString() });
    return ok;
  }, [markTransferred, patch]);

  const deliver = useCallback((list, integrations) => {
    const groups = integrations.map(i => [i, list.map(lead => ({
      id: uid('log'), integrationId: i.id, leadId: lead.id, leadName: lead.name, orgId: lead.orgId, status: 'pending', code: null, at: new Date().toISOString(),
    }))]);
    const entries = groups.flatMap(([, g]) => g);
    if (!entries.length) return Promise.resolve(false);
    patch(s => ({ logs: [...entries, ...s.logs].slice(0, 400) }));
    return Promise.all(groups.map(([i, g]) => settle(g, i))).then(r => r.every(Boolean));
  }, [patch, settle]);

  /* ---------- Webhooks (simulated, no network request is made) ---------- */
  /** Settles pending webhook deliveries, retrying 5xx and timeouts up to the webhook's retry limit. */
  const settleWebhook = useCallback(async function settleRun(ids, webhookId, delay = 1200) {
    await wait(delay);
    const s = latest.current;
    const w = s.webhooks.find(x => x.id === webhookId);
    if (!w) return false;
    const result = simulateResponse(w);
    const at = new Date().toISOString();
    const set = new Set(ids);
    // Decided here, outside the state update, so it runs exactly once.
    const transient = !result.ok && result.httpStatus >= 500;
    const retry = transient ? s.webhookLogs.filter(l => set.has(l.id) && l.attempts + 1 <= (w.retries || 0)).map(l => l.id) : [];
    const again = new Set(retry);
    patch(st => ({
      webhookLogs: st.webhookLogs.map(l => {
        if (!set.has(l.id)) return l;
        const attempt = { attempt: l.attempts + 1, at, httpStatus: result.httpStatus, ok: result.ok, ms: result.ms, error: result.error };
        // A delivery that will be retried automatically stays pending until the retry settles.
        return { ...l, status: result.ok ? 'delivered' : again.has(l.id) ? 'pending' : 'failed', httpStatus: result.httpStatus, ms: result.ms, response: result.body, error: result.error, attempts: l.attempts + 1, history: [...l.history, attempt], at };
      }),
    }));
    notify(w.orgId, { category: 'webhook', tone: result.ok ? 'success' : 'error', title: result.ok ? 'Webhook delivery succeeded' : 'Webhook delivery failed', body: `${w.name}: ${plural(ids.length, 'delivery', 'deliveries')}${result.ok ? ' accepted' : `, ${result.error}`}`, to: result.ok ? '/webhook-logs' : '/webhook-logs?status=failed' });
    logActivity(result.ok ? 'Webhook delivery succeeded' : 'Webhook delivery failed', 'Webhooks', { orgId: w.orgId, status: result.ok ? 'success' : 'failed', target: w.name, details: { deliveries: ids.length, httpStatus: result.httpStatus, ...(result.error ? { error: result.error } : {}) }, actor: null });
    if (retry.length) settleRun(retry, webhookId, 2500);
    return result.ok;
  }, [logActivity, notify, patch]);

  /** Sends leads to webhooks. trigger: auto, manual or retry. */
  const deliverWebhook = useCallback((webhook, list, trigger = 'manual') => {
    const org = latest.current.organizations.find(o => o.id === webhook.orgId);
    const at = new Date().toISOString();
    const records = list.filter(l => l.orgId === webhook.orgId).map(lead => deliveryRecord({ id: uid('dlv'), webhook, lead, org, result: null, at, trigger }));
    if (!records.length) return Promise.resolve(false);
    patch(s => ({ webhookLogs: [...records, ...s.webhookLogs].slice(0, 600) }));
    return settleWebhook(records.map(r => r.id), webhook.id);
  }, [patch, settleWebhook]);

  const retryWebhookDelivery = useCallback(id => {
    const log = latest.current.webhookLogs.find(l => l.id === id);
    if (!log) return;
    patch(s => ({ webhookLogs: s.webhookLogs.map(l => (l.id === id ? { ...l, status: 'pending', trigger: 'retry' } : l)) }));
    toast('Retrying delivery (simulated).');
    settleWebhook([id], log.webhookId, 1000);
  }, [patch, settleWebhook, toast]);

  /** Simulated connection test. Returns the outcome after a short wait. */
  const testWebhook = useCallback(async (webhook, outcome = 'auto') => {
    await wait(900);
    const result = simulateResponse(webhook, outcome);
    if (webhook.id) logActivity('Webhook tested', 'Webhooks', { orgId: webhook.orgId, status: result.ok ? 'success' : 'failed', target: webhook.name, details: { httpStatus: result.httpStatus, simulated: true } });
    return result;
  }, [logActivity]);

  /** Only active, auto-delivery webhooks of an organization whose plan includes webhooks receive new leads. */
  const autoDeliverWebhooks = useCallback(list => {
    const s = latest.current;
    for (const w of s.webhooks) {
      const org = s.organizations.find(o => o.id === w.orgId);
      if (w.status !== 'active' || !w.autoDelivery || org?.status !== 'active' || !orgFeatures(s, w.orgId).has('webhooks')) continue;
      const mine = list.filter(l => l.orgId === w.orgId);
      if (mine.length) deliverWebhook(w, mine, 'auto');
    }
  }, [deliverWebhook]);

  /** Adds leads, then runs every downstream rule: webhooks, legacy auto delivery and automation rules. Returns how many automations were scheduled. */
  const addLeads = useCallback(list => {
    patch(s => ({ addedLeads: [...list, ...s.addedLeads] }));
    const { prefs, integrations } = latest.current;
    const byOrg = Object.groupBy ? Object.groupBy(list, l => l.orgId) : list.reduce((m, l) => ((m[l.orgId] ??= []).push(l), m), {});
    for (const [orgId, mine] of Object.entries(byOrg)) {
      notify(orgId, { category: 'lead', tone: 'info', title: mine.length === 1 ? 'New lead received' : `${mine.length} new leads received`, body: mine.length === 1 ? `${mine[0].name} from ${mine[0].accountName}.` : mine.slice(0, 3).map(l => l.name).join(', '), to: mine.length === 1 ? `/leads?lead=${mine[0].id}` : '/leads?range=today' });
    }
    autoDeliverWebhooks(list);
    const scheduled = engine.current.schedule ? engine.current.schedule(list, 'created') : 0;
    if (prefs.autoDeliver) {
      for (const i of integrations.filter(x => x.enabled)) deliver(list.filter(l => covers(i, l)), [i]);
    }
    return scheduled;
  }, [patch, deliver, autoDeliverWebhooks, notify]);

  const newLeads = useCallback((account, count) => {
    const industry = latest.current.organizations.find(o => o.id === account.orgId)?.industry;
    const floor = startOfDay(Date.now()).getTime();
    return Array.from({ length: count }, (_, i) => ({
      ...makeLead({ id: uid('new'), account, industry, rand: Math.random, date: new Date(Math.max(Date.now() - i * 240000 - 15000, floor)) }),
      status: 'new', followUp: '',
    }));
  }, []);

  /* ---------- Accounts ---------- */
  const sync = useCallback(async (ids, { quiet } = {}) => {
    const targets = latest.current.accounts.filter(a => ids.includes(a.id) && a.status === 'active');
    if (!targets.length) return;
    setSyncing(s => ({ ...s, ...Object.fromEntries(targets.map(a => [a.id, true])) }));
    await wait(1300);
    const single = targets.length === 1;
    const found = targets.flatMap(a => {
      const hasForms = a.sources.some(p => p.forms.some(f => f.monitored));
      return hasForms ? newLeads(a, single ? 1 + Math.floor(Math.random() * 2) : Math.random() < 0.25 ? 1 : 0) : [];
    });
    const at = new Date().toISOString();
    const done = new Set(targets.map(a => a.id));
    patch(s => ({ accounts: s.accounts.map(a => (done.has(a.id) ? { ...a, lastSync: at } : a)) }));
    if (found.length) addLeads(found);
    setSyncing(s => Object.fromEntries(Object.entries(s).filter(([k]) => !done.has(k))));
    logActivity('Account synced', 'Accounts', { orgId: targets[0].orgId, target: single ? targets[0].name : plural(targets.length, 'account'), details: { newLeads: found.length } });
    if (!quiet) toast(found.length ? `Sync complete. ${plural(found.length, 'new lead')} (simulated).` : 'Sync complete. No new leads.');
  }, [addLeads, logActivity, newLeads, patch, toast]);

  const connectAccounts = useCallback(list => {
    const at = new Date().toISOString();
    const added = list.map(a => ({ ...a, status: 'active', connectedAt: at, lastSync: at }));
    patch(s => ({ accounts: [...added, ...s.accounts] }));
    const first = added.flatMap(a => newLeads(a, 2 + Math.floor(Math.random() * 3)));
    addLeads(first);
    for (const a of added) logActivity('Account connected', 'Accounts', { orgId: a.orgId, target: a.name });
    return first.length;
  }, [addLeads, logActivity, newLeads, patch]);

  const setAccount = useCallback((id, part) => patch(s => ({ accounts: s.accounts.map(a => (a.id === id ? { ...a, ...part } : a)) })), [patch]);

  const reconnect = useCallback(account => {
    const at = new Date().toISOString();
    setAccount(account.id, { status: 'active', lastSync: at });
    const missed = newLeads(account, 2);
    addLeads(missed);
    logActivity('Account connected', 'Accounts', { orgId: account.orgId, target: account.name, details: { reconnected: true } });
    toast(`${account.name} is active again. ${missed.length} leads collected (simulated).`);
  }, [addLeads, logActivity, newLeads, setAccount, toast]);

  const disconnect = useCallback(account => {
    setAccount(account.id, { status: 'inactive' });
    logActivity('Account disconnected', 'Accounts', { orgId: account.orgId, target: account.name });
    toast(`${account.name} disconnected. Its leads are kept.`);
  }, [logActivity, setAccount, toast]);

  const toggleForm = useCallback((accountId, formId) => patch(s => ({
    accounts: s.accounts.map(a => a.id !== accountId ? a : {
      ...a, sources: a.sources.map(p => ({ ...p, forms: p.forms.map(f => (f.id === formId ? { ...f, monitored: !f.monitored } : f)) })),
    }),
  })), [patch]);

  /* ---------- Leads ---------- */
  const updateLeads = useCallback((ids, part) => {
    const changed = part.status ? leadsRef.current.filter(l => ids.includes(l.id) && l.status !== part.status).map(l => ({ ...l, ...part })) : [];
    patch(s => {
      const leadEdits = { ...s.leadEdits };
      for (const id of ids) leadEdits[id] = { ...leadEdits[id], ...part };
      return { leadEdits };
    });
    // Status change is an automation trigger.
    if (changed.length && engine.current.schedule) engine.current.schedule(changed, 'status');
  }, [patch]);

  /** A lead typed in by hand. It goes through the same delivery rules as collected leads. */
  const createLead = useCallback(({ account, ...fields }) => {
    const base = newLeads(account, 1)[0];
    const lead = { ...base, ...fields, id: uid('man'), date: new Date().toISOString(), duplicate: false, manual: true };
    addLeads([lead]);
    logActivity('Lead created', 'Leads', { orgId: account.orgId, target: lead.name });
    return lead;
  }, [addLeads, logActivity, newLeads]);

  const deleteLeads = useCallback((list) => {
    const ids = list.map(l => l.id);
    patch(s => ({ deletedLeads: [...new Set([...s.deletedLeads, ...ids])] }));
    logActivity('Leads deleted', 'Leads', { orgId: list[0]?.orgId, status: 'warning', target: plural(ids.length, 'lead'), details: { leads: list.slice(0, 10).map(l => l.name) } });
    toast(`${plural(ids.length, 'lead')} deleted.`);
  }, [logActivity, patch, toast]);

  /* ---------- Organization scope ---------- */
  const scoped = useMemo(() => {
    if (isSuper) return { accounts: db.accounts, leads, integrations: db.integrations, logs: db.logs, webhooks: db.webhooks, webhookLogs: db.webhookLogs, exports: db.exports, activity: db.activity, apiIntegrations: db.apiIntegrations, pods: db.pods, leadTransfers: db.leadTransfers, rules: db.automationRules, executions: db.automationExecutions, notifications: db.notifications };
    const match = x => x.orgId === scope;
    return {
      accounts: db.accounts.filter(match),
      leads: leads.filter(match),
      integrations: db.integrations.filter(match),
      logs: db.logs.filter(match),
      webhooks: db.webhooks.filter(match),
      webhookLogs: db.webhookLogs.filter(match),
      exports: db.exports.filter(match),
      activity: db.activity.filter(match),
      apiIntegrations: db.apiIntegrations.filter(match),
      pods: db.pods.filter(match),
      leadTransfers: db.leadTransfers.filter(match),
      rules: db.automationRules.filter(match),
      executions: db.automationExecutions.filter(match),
      notifications: db.notifications.filter(match),
    };
  }, [isSuper, scope, db.accounts, db.integrations, db.logs, db.webhooks, db.webhookLogs, db.exports, db.activity, db.apiIntegrations, db.pods, db.leadTransfers, db.automationRules, db.automationExecutions, db.notifications, leads]);

  const switchOrganization = useCallback(id => {
    if (!myOrgs.some(o => o.id === id)) return toast('You do not have access to that organization.', 'error');
    patch({ orgScope: id });
    return toast(`Switched to ${orgName(id)}.`);
  }, [myOrgs, orgName, patch, toast]);

  /* ---------- Exports ---------- */
  const exportLeads = useCallback(({ name, filters, fields }) => {
    // Only leads this person can see can ever be exported.
    const list = filterLeads(scoped.leads, filters);
    if (!list.length) {
      toast('There are no leads to export with these filters.', 'error');
      return 0;
    }
    const stamp = new Date().toISOString();
    const orgId = filters.orgId && filters.orgId !== 'all' ? filters.orgId : scope;
    const fileName = `${slug(orgName(orgId))}_leads_${dayKey(stamp)}_${list.length}.csv`;
    downloadText(fileName, leadsToCsv(list, fields, orgName));
    const u = meRef.current;
    const entry = { id: uid('exp'), name, at: stamp, orgId, fileName, format: 'CSV', status: 'completed', filters, fields: fields || null, count: list.length, by: u?.name ?? 'Unknown', userId: u?.id ?? null, userEmail: u?.email ?? '' };
    patch(s => ({ exports: [entry, ...s.exports].slice(0, 100) }));
    // Downloading a CSV counts as a transfer.
    const moved = list.filter(l => !l.transfer).map(l => l.id);
    if (moved.length) markTransferred(moved, { method: 'csv', to: 'CSV download', at: stamp });
    const applied = Object.fromEntries(Object.entries(filters).filter(([k, v]) => v && v !== 'all' && k !== 'ids'));
    logActivity('Leads exported', 'Exports', { orgId, target: fileName, details: { records: list.length, format: 'CSV', filters: filters.ids ? { selection: `${filters.ids.length} hand-picked leads` } : applied } });
    toast(`${plural(list.length, 'lead')} downloaded as CSV.${moved.length ? ` ${num(moved.length)} moved to Transferred.` : ''}`);
    return list.length;
  }, [scoped.leads, scope, logActivity, markTransferred, orgName, patch, toast]);

  /* ---------- Organizations ---------- */
  const createOrganization = useCallback(({ planId, owner, ...data }) => {
    const s = latest.current;
    const id = uid('org');
    const now = new Date().toISOString();
    const org = { status: 'active', city: '', phone: '', email: '', ...data, id, code: `UF-${1001 + s.organizations.length}`, createdAt: now };
    const plan = planId || s.system.defaultPlanId;
    const sub = { id: uid('sub'), orgId: id, planId: plan, status: 'trial', startedAt: now, addons: [], history: [{ from: null, to: plan, at: now, by: meRef.current?.name ?? 'System' }] };
    const u = meRef.current;
    patch(st => {
      let users = st.users;
      if (u && !u.platform) users = users.map(x => (x.id === u.id ? { ...x, memberships: [...x.memberships, { orgId: id, roleId: 'role_owner' }] } : x));
      if (owner?.email) users = [{ id: uid('u'), name: owner.name, email: owner.email, memberships: [{ orgId: id, roleId: 'role_owner' }], status: 'invited', createdAt: now, lastActive: null }, ...users];
      return { organizations: [...st.organizations, org], subscriptions: [...st.subscriptions, sub], users, ...(u && !u.platform ? { orgScope: id } : {}) };
    });
    logActivity('Organization created', 'Organizations', { orgId: id, target: org.name, details: { plan: s.plans.find(p => p.id === plan)?.name } });
    return org;
  }, [logActivity, patch]);

  const updateOrganization = useCallback((id, part, note) => {
    const before = latest.current.organizations.find(o => o.id === id);
    patch(s => ({ organizations: s.organizations.map(o => (o.id === id ? { ...o, ...part } : o)) }));
    logActivity(note || 'Organization updated', 'Organizations', { orgId: id, target: part.name || before?.name, status: note === 'Organization suspended' ? 'warning' : 'success', details: part.suspendedReason ? { reason: part.suspendedReason } : { fields: Object.keys(part).join(', ') } });
    notify(id, { category: 'org', tone: note === 'Organization suspended' ? 'warning' : 'info', title: note || 'Organization updated', body: part.suspendedReason || `${part.name || before?.name}: ${Object.keys(part).join(', ')} changed.`, to: '/organizations' });
  }, [logActivity, notify, patch]);

  const suspendOrganization = useCallback((id, reason) => updateOrganization(id, { status: 'suspended', suspendedReason: reason || 'Suspended by UpgrateFlow.' }, 'Organization suspended'), [updateOrganization]);
  const activateOrganization = useCallback(id => updateOrganization(id, { status: 'active', suspendedReason: '' }, 'Organization activated'), [updateOrganization]);

  /* ---------- Users ---------- */
  const createUser = useCallback(({ name, email, orgId, roleId, platform }) => {
    const s = latest.current;
    const existing = s.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existing && !platform) {
      if (existing.memberships.some(m => m.orgId === orgId)) return { error: 'This person is already a member of that organization.' };
      patch(st => ({ users: st.users.map(u => (u.id === existing.id ? { ...u, memberships: [...u.memberships, { orgId, roleId }] } : u)) }));
      logActivity('User invited', 'Users', { orgId, target: email, details: { role: s.roles.find(r => r.id === roleId)?.name, existingUser: true } });
      notify(orgId, { category: 'team', tone: 'success', title: 'New user added', body: `${existing.name} (${email}) joined as ${s.roles.find(r => r.id === roleId)?.name ?? 'member'}.`, to: '/team' });
      return { user: existing };
    }
    if (existing) return { error: 'A user with this email already exists.' };
    const user = { id: uid('u'), name, email, memberships: platform ? [] : [{ orgId, roleId }], ...(platform ? { platform: true, roleId: 'role_super' } : {}), status: 'invited', createdAt: new Date().toISOString(), lastActive: null };
    patch(st => ({ users: [user, ...st.users] }));
    logActivity('User invited', 'Users', { orgId: orgId || null, target: email, details: { role: s.roles.find(r => r.id === (platform ? 'role_super' : roleId))?.name } });
    if (orgId && !platform) notify(orgId, { category: 'team', tone: 'success', title: 'New user added', body: `${name} (${email}) was invited as ${s.roles.find(r => r.id === roleId)?.name ?? 'member'}.`, to: '/team' });
    return { user };
  }, [logActivity, notify, patch]);

  const updateUser = useCallback((id, part, action = 'User updated') => {
    const u = latest.current.users.find(x => x.id === id);
    patch(s => ({ users: s.users.map(x => (x.id === id ? { ...x, ...part } : x)) }));
    logActivity(action, 'Users', { orgId: (part.memberships || u?.memberships)?.[0]?.orgId ?? null, target: u?.email, details: part.status ? { status: part.status } : { fields: Object.keys(part).join(', ') } });
  }, [logActivity, patch]);

  /** orgId given: removes the person from that organization only. */
  const deleteUser = useCallback((id, orgId) => {
    const u = latest.current.users.find(x => x.id === id);
    if (!u) return;
    if (orgId && u.memberships.length > 1) patch(s => ({ users: s.users.map(x => (x.id === id ? { ...x, memberships: x.memberships.filter(m => m.orgId !== orgId) } : x)) }));
    else patch(s => ({ users: s.users.filter(x => x.id !== id) }));
    logActivity('User removed', 'Users', { orgId: orgId || u.memberships[0]?.orgId || null, status: 'warning', target: u.email });
  }, [logActivity, patch]);

  const assignRole = useCallback((userId, orgId, roleId) => {
    const s = latest.current;
    const u = s.users.find(x => x.id === userId);
    patch(st => ({ users: st.users.map(x => (x.id === userId ? { ...x, memberships: x.memberships.map(m => (m.orgId === orgId ? { ...m, roleId } : m)) } : x)) }));
    logActivity('Role assigned', 'Roles', { orgId, target: u?.email, details: { role: s.roles.find(r => r.id === roleId)?.name } });
  }, [logActivity, patch]);

  /* ---------- Roles ---------- */
  const saveRole = useCallback(role => {
    const isNew = !latest.current.roles.some(r => r.id === role.id);
    const item = isNew ? { ...role, id: uid('role'), system: false, scope: 'org' } : role;
    patch(s => ({ roles: isNew ? [...s.roles, item] : s.roles.map(r => (r.id === item.id ? item : r)) }));
    logActivity(isNew ? 'Role created' : 'Role updated', 'Roles', { target: item.name, details: { permissions: item.permissions.length } });
    return item;
  }, [logActivity, patch]);

  const deleteRole = useCallback(id => {
    const r = latest.current.roles.find(x => x.id === id);
    patch(s => ({ roles: s.roles.filter(x => x.id !== id) }));
    logActivity('Role deleted', 'Roles', { status: 'warning', target: r?.name });
  }, [logActivity, patch]);

  /* ---------- Plans, add-ons, subscriptions, invoices ---------- */
  const savePlan = useCallback(plan => {
    const isNew = !plan.id;
    const item = isNew ? { ...plan, id: uid('plan') } : plan;
    patch(s => ({ plans: isNew ? [...s.plans, item] : s.plans.map(p => (p.id === item.id ? item : p)) }));
    logActivity(isNew ? 'Plan created' : 'Plan updated', 'Billing', { target: item.name, details: { monthly: item.monthly, perLead: item.perLead, maxUsers: item.maxUsers, active: item.active } });
    return item;
  }, [logActivity, patch]);

  const deletePlan = useCallback(id => {
    const p = latest.current.plans.find(x => x.id === id);
    patch(s => ({ plans: s.plans.filter(x => x.id !== id) }));
    logActivity('Plan deleted', 'Billing', { status: 'warning', target: p?.name });
  }, [logActivity, patch]);

  const saveAddon = useCallback(addon => {
    const isNew = !addon.id;
    const item = isNew ? { ...addon, id: uid('addon') } : addon;
    patch(s => ({ addons: isNew ? [...s.addons, item] : s.addons.map(a => (a.id === item.id ? item : a)) }));
    logActivity(isNew ? 'Add-on created' : 'Add-on updated', 'Billing', { target: item.name, details: { price: item.price, active: item.active } });
    return item;
  }, [logActivity, patch]);

  const assignAddon = useCallback((orgId, addonId, qty = 1) => {
    const s = latest.current;
    const addon = s.addons.find(a => a.id === addonId);
    patch(st => ({
      subscriptions: st.subscriptions.map(sub => sub.orgId !== orgId ? sub : {
        ...sub, addons: sub.addons.some(a => a.addonId === addonId) ? sub.addons.map(a => (a.addonId === addonId ? { ...a, qty } : a)) : [...sub.addons, { addonId, qty, since: new Date().toISOString() }],
      }),
    }));
    logActivity('Add-on purchased', 'Billing', { orgId, target: `${addon?.name}${qty > 1 ? ` x ${qty}` : ''}`, details: { monthly: (addon?.price || 0) * qty } });
    notify(orgId, { category: 'billing', tone: 'success', title: 'Add-on activated', body: `${addon?.name}${qty > 1 ? ` x ${qty}` : ''} was added to the subscription.`, to: '/billing' });
  }, [logActivity, notify, patch]);

  const removeAddon = useCallback((orgId, addonId) => {
    const addon = latest.current.addons.find(a => a.id === addonId);
    patch(st => ({ subscriptions: st.subscriptions.map(sub => (sub.orgId !== orgId ? sub : { ...sub, addons: sub.addons.filter(a => a.addonId !== addonId) })) }));
    logActivity('Add-on removed', 'Billing', { orgId, target: addon?.name });
  }, [logActivity, patch]);

  const updateSubscription = useCallback((orgId, part) => {
    const s = latest.current;
    const sub = s.subscriptions.find(x => x.orgId === orgId);
    if (!sub) return;
    const at = new Date().toISOString();
    const changedPlan = part.planId && part.planId !== sub.planId;
    const next = { ...sub, ...part, history: changedPlan ? [{ from: sub.planId, to: part.planId, at, by: meRef.current?.name ?? 'System' }, ...sub.history] : sub.history };
    if (changedPlan && sub.status === 'trial' && !part.status) next.status = 'active';
    patch(st => ({ subscriptions: st.subscriptions.map(x => (x.orgId === orgId ? next : x)) }));
    const name = id => s.plans.find(p => p.id === id)?.name;
    logActivity('Subscription changed', 'Billing', { orgId, target: changedPlan ? `${name(sub.planId)} to ${name(part.planId)}` : `Status ${part.status}`, details: part });
    notify(orgId, { category: 'billing', tone: 'info', title: 'Subscription changed', body: changedPlan ? `Plan changed from ${name(sub.planId)} to ${name(part.planId)}.` : `Subscription status is now ${part.status}.`, to: '/billing' });
  }, [logActivity, notify, patch]);

  const payInvoice = useCallback((id, method = 'UPI') => {
    const inv = latest.current.invoices.find(i => i.id === id);
    const at = new Date().toISOString();
    patch(s => ({
      invoices: s.invoices.map(i => (i.id === id ? { ...i, status: 'paid', paidAt: at, method, reference: `pay_demo_${Math.random().toString(36).slice(2, 9)}` } : i)),
      subscriptions: s.subscriptions.map(sub => {
        if (sub.orgId !== inv.orgId || sub.status !== 'past_due') return sub;
        const left = s.invoices.filter(i => i.orgId === inv.orgId && i.id !== id && i.status !== 'paid' && Date.parse(i.dueAt) < Date.now());
        return left.length ? sub : { ...sub, status: 'active' };
      }),
    }));
    logActivity('Payment received', 'Billing', { orgId: inv?.orgId, target: inv?.number, details: { amount: inv?.amount, method, simulated: true } });
    notify(inv?.orgId, { category: 'billing', tone: 'success', title: 'Payment received', body: `Invoice ${inv?.number} paid by ${method} (simulated).`, to: '/billing' });
  }, [logActivity, notify, patch]);

  /* ---------- Webhook configuration ---------- */
  const createWebhook = useCallback(data => {
    const w = { ...data, id: uid('wh'), createdAt: new Date().toISOString(), createdBy: meRef.current?.id ?? null };
    patch(s => ({ webhooks: [w, ...s.webhooks] }));
    logActivity('Webhook created', 'Webhooks', { orgId: w.orgId, target: w.name, details: { url: w.url, auth: w.authType, autoDelivery: w.autoDelivery } });
    return w;
  }, [logActivity, patch]);

  const updateWebhook = useCallback((id, part, action) => {
    const before = latest.current.webhooks.find(w => w.id === id);
    patch(s => ({ webhooks: s.webhooks.map(w => (w.id === id ? { ...w, ...part } : w)) }));
    const verb = action || (part.status && part.status !== before?.status ? (part.status === 'active' ? 'Webhook activated' : 'Webhook deactivated') : 'Webhook updated');
    logActivity(verb, 'Webhooks', { orgId: before?.orgId, target: part.name || before?.name, details: Object.keys(part).filter(k => k !== 'auth').length ? { fields: Object.keys(part).join(', ') } : null });
  }, [logActivity, patch]);

  const deleteWebhook = useCallback(id => {
    const w = latest.current.webhooks.find(x => x.id === id);
    patch(s => ({ webhooks: s.webhooks.filter(x => x.id !== id) }));
    logActivity('Webhook deleted', 'Webhooks', { orgId: w?.orgId, status: 'warning', target: w?.name });
  }, [logActivity, patch]);

  /* ---------- Integrations (existing CRM / ERP destinations) ---------- */
  const saveIntegration = useCallback(item => {
    const isNew = !latest.current.integrations.some(i => i.id === item.id);
    patch(s => ({ integrations: upsert(s.integrations, item) }));
    logActivity(isNew ? 'Integration created' : 'Integration updated', 'Integrations', { orgId: item.orgId === 'all' ? null : item.orgId, target: item.name, details: { enabled: item.enabled } });
  }, [logActivity, patch]);

  /* ---------- API integrations (send leads to third-party software; simulated) ---------- */
  const saveApiIntegration = useCallback(data => {
    const s = latest.current;
    const isNew = !data.id || !s.apiIntegrations.some(a => a.id === data.id);
    const item = isNew
      ? { ...data, id: uid('api'), createdAt: new Date().toISOString(), createdBy: meRef.current?.id ?? null, lastUsed: null, totalTransfers: 0, failedTransfers: 0 }
      : { ...s.apiIntegrations.find(a => a.id === data.id), ...data };
    patch(st => ({ apiIntegrations: upsert(st.apiIntegrations, item) }));
    // Never log the credential itself, only its type.
    logActivity(isNew ? 'API integration created' : 'API integration updated', 'API Integrations', { orgId: item.orgId, target: item.name, details: { id: item.id, url: item.url, method: item.method, auth: item.authType, status: item.status } });
    toast(isNew ? `${item.name} saved. ID ${item.id}.` : `${item.name} updated.`);
    return item;
  }, [logActivity, patch, toast]);

  const setApiStatus = useCallback((id, status) => {
    const a = latest.current.apiIntegrations.find(x => x.id === id);
    patch(s => ({ apiIntegrations: s.apiIntegrations.map(x => (x.id === id ? { ...x, status } : x)) }));
    logActivity(status === 'active' ? 'API integration activated' : 'API integration deactivated', 'API Integrations', { orgId: a?.orgId, target: a?.name, status: status === 'active' ? 'success' : 'warning' });
    toast(`${a?.name} ${status === 'active' ? 'activated' : 'deactivated'}.`);
  }, [logActivity, patch, toast]);

  const deleteApiIntegration = useCallback(id => {
    const a = latest.current.apiIntegrations.find(x => x.id === id);
    const affected = latest.current.automationRules.filter(r => r.destination.type === 'api' && r.destination.id === id && r.status === 'active');
    patch(s => ({
      apiIntegrations: s.apiIntegrations.filter(x => x.id !== id),
      automationRules: s.automationRules.map(r => (r.destination.type === 'api' && r.destination.id === id && r.status === 'active' ? { ...r, status: 'paused' } : r)),
    }));
    logActivity('API integration deleted', 'API Integrations', { orgId: a?.orgId, status: 'warning', target: a?.name, details: affected.length ? { pausedRules: affected.map(r => r.name).join(', ') } : null });
    toast(`${a?.name} deleted.${affected.length ? ` ${plural(affected.length, 'rule')} paused.` : ''}`);
  }, [logActivity, patch, toast]);

  const testApiIntegration = useCallback(async (api, outcome = 'auto') => {
    await simulateLatency(900);
    const r = simulateApi(api, 0, outcome);
    if (api.id) logActivity('API integration tested', 'API Integrations', { orgId: api.orgId, status: r.ok ? 'success' : 'failed', target: api.name, details: { httpStatus: r.httpStatus, simulated: true } });
    return r;
  }, [logActivity]);

  const addTransfer = useCallback(t => patch(s => ({ leadTransfers: [t, ...s.leadTransfers].slice(0, 500) })), [patch]);
  const updateTransfer = useCallback((id, part) => patch(s => ({ leadTransfers: s.leadTransfers.map(t => (t.id === id ? { ...t, ...part } : t)) })), [patch]);

  /**
   * Sends leads to an API integration, one simulated request per lead.
   * opts: { type: 'manual_api' | 'automated', ruleId, executionId, mapping } (mapping overrides the body template).
   * Returns the finished transfer record.
   */
  const sendLeadsByApi = useCallback(async (api, list, opts = {}) => {
    const type = opts.type || 'manual_api';
    const s = latest.current;
    const org = s.organizations.find(o => o.id === api.orgId);
    const mine = list.filter(l => l.orgId === api.orgId);
    const payloadOf = lead => (opts.mapping?.length ? buildPayload(opts.mapping, lead, org) : renderBody(api.body, lead, org));
    const t = {
      id: uid('trf'), orgId: api.orgId, type, status: 'processing', at: new Date().toISOString(),
      destination: { type: 'api', id: api.id, name: api.name }, endpoint: api.url, method: api.method,
      leadIds: mine.map(l => l.id), leadNames: mine.map(l => l.name), payload: mine.slice(0, 5).map(payloadOf), response: null, failed: [],
      ruleId: opts.ruleId ?? null, executionId: opts.executionId ?? null, by: type === 'automated' ? 'Automation' : meRef.current?.name ?? 'System', attempts: 1,
    };
    addTransfer(t);
    await simulateLatency(type === 'automated' ? 700 : 1400);
    const results = mine.map((lead, i) => ({ lead, r: api.status === 'active' ? simulateApi(api, i) : { ok: false, httpStatus: 0, error: 'The integration is inactive.' } }));
    const failed = results.filter(x => !x.r.ok).map(x => ({ leadId: x.lead.id, leadName: x.lead.name, error: x.r.error, httpStatus: x.r.httpStatus }));
    const okLeads = results.filter(x => x.r.ok).map(x => x.lead);
    const status = !failed.length ? 'completed' : okLeads.length ? 'partially_failed' : 'failed';
    const first = results[0]?.r;
    const response = results.length === 1 ? { httpStatus: first.httpStatus, body: first.body ?? null, ms: first.ms } : { httpStatus: failed.length && okLeads.length ? 207 : first?.httpStatus, accepted: okLeads.length, rejected: failed.length };
    const done = { ...t, status, failed, response };
    updateTransfer(t.id, { status, failed, response });
    const at = new Date().toISOString();
    patch(st => ({ apiIntegrations: st.apiIntegrations.map(a => (a.id === api.id ? { ...a, lastUsed: at, totalTransfers: a.totalTransfers + okLeads.length, failedTransfers: a.failedTransfers + failed.length } : a)) }));
    if (okLeads.length) markTransferred(okLeads.map(l => l.id), { method: 'api', to: api.name, at });
    const label = type === 'automated' ? 'Automated transfer' : 'Manual transfer';
    logActivity(status === 'completed' ? `${label} completed` : status === 'failed' ? `${label} failed` : `${label} partially failed`, 'Lead Transfers', {
      orgId: api.orgId, status: status === 'completed' ? 'success' : status === 'failed' ? 'failed' : 'warning', target: api.name,
      details: { transferId: t.id, leads: mine.length, delivered: okLeads.length, failed: failed.length, simulated: true }, actor: type === 'automated' ? null : undefined,
    });
    if (type !== 'automated') {
      notify(api.orgId, { category: 'transfer', tone: status === 'completed' ? 'success' : status === 'failed' ? 'error' : 'warning', title: status === 'completed' ? 'Manual transfer completed' : status === 'failed' ? 'Manual transfer failed' : 'Manual transfer partially failed', body: `${api.name}: ${okLeads.length} of ${mine.length} leads delivered.${failed[0] ? ` ${failed[0].error}` : ''}`, to: `/transfers?transfer=${t.id}` });
      toast(status === 'completed' ? `${plural(okLeads.length, 'lead')} sent to ${api.name} (simulated).` : `${plural(failed.length, 'lead')} failed to send to ${api.name}.`, status === 'completed' ? 'success' : 'error');
    }
    return done;
  }, [addTransfer, logActivity, markTransferred, notify, patch, toast, updateTransfer]);

  /** Retries only the failed leads of an API transfer, updating the same record. */
  const retryTransfer = useCallback(async id => {
    const s = latest.current;
    const t = s.leadTransfers.find(x => x.id === id);
    const api = t && s.apiIntegrations.find(a => a.id === t.destination.id);
    if (!t || !api) { toast('The integration for this transfer no longer exists.', 'error'); return; }
    const failedIds = new Set(t.failed.map(f => f.leadId));
    const list = leadsRef.current.filter(l => failedIds.has(l.id));
    updateTransfer(id, { status: 'processing' });
    await simulateLatency(1100);
    // A retry gets a fresh chance: deterministic "partial" rejections are skipped by shifting the index.
    const results = list.map((lead, i) => ({ lead, r: api.status === 'active' ? simulateApi(api, i * 3) : { ok: false, httpStatus: 0, error: 'The integration is inactive.' } }));
    const stillFailed = results.filter(x => !x.r.ok).map(x => ({ leadId: x.lead.id, leadName: x.lead.name, error: x.r.error, httpStatus: x.r.httpStatus }));
    const ok = results.filter(x => x.r.ok).map(x => x.lead);
    const total = t.leadIds.length;
    const status = !stillFailed.length ? 'completed' : stillFailed.length === total ? 'failed' : 'partially_failed';
    const at = new Date().toISOString();
    updateTransfer(id, { status, failed: stillFailed, attempts: (t.attempts || 1) + 1, response: { ...t.response, retriedAt: at, retryAccepted: ok.length, retryRejected: stillFailed.length } });
    patch(st => ({ apiIntegrations: st.apiIntegrations.map(a => (a.id === api.id ? { ...a, lastUsed: at, totalTransfers: a.totalTransfers + ok.length, failedTransfers: a.failedTransfers + stillFailed.length } : a)) }));
    if (ok.length) markTransferred(ok.map(l => l.id), { method: 'api', to: api.name, at });
    if (t.executionId) patch(st => ({ automationExecutions: st.automationExecutions.map(e => (e.id === t.executionId ? { ...e, status: status === 'completed' ? 'completed' : 'failed', error: status === 'completed' ? null : e.error, executedAt: at, attempts: e.attempts + 1 } : e)) }));
    logActivity('Transfer retried', 'Lead Transfers', { orgId: t.orgId, status: stillFailed.length ? 'warning' : 'success', target: t.id, details: { retried: list.length, delivered: ok.length, failed: stillFailed.length } });
    toast(stillFailed.length ? `${plural(stillFailed.length, 'lead')} still failing.` : `${plural(ok.length, 'lead')} delivered on retry.`, stillFailed.length ? 'error' : 'success');
  }, [logActivity, markTransferred, patch, toast, updateTransfer]);

  /* ---------- Pods ---------- */
  /** Assigns leads to a pod of their organization. opts.type: 'pod' (manual) or 'automated'. */
  const transferToPod = useCallback((pod, list, opts = {}) => {
    const type = opts.type || 'pod';
    const mine = list.filter(l => l.orgId === pod.orgId);
    const at = new Date().toISOString();
    const t = {
      id: uid('trf'), orgId: pod.orgId, type, status: 'completed', at, destination: { type: 'pod', id: pod.id, name: pod.name },
      endpoint: null, method: null, leadIds: mine.map(l => l.id), leadNames: mine.map(l => l.name), payload: null,
      response: { assignedTo: pod.name, podLead: pod.leadName }, failed: [], ruleId: opts.ruleId ?? null, executionId: opts.executionId ?? null,
      by: type === 'automated' ? 'Automation' : meRef.current?.name ?? 'System', attempts: 1,
    };
    addTransfer(t);
    patch(s => {
      const leadEdits = { ...s.leadEdits };
      for (const l of mine) leadEdits[l.id] = { ...leadEdits[l.id], podId: pod.id, podName: pod.name };
      return { leadEdits };
    });
    markTransferred(mine.map(l => l.id), { method: 'pod', to: pod.name, at });
    logActivity(type === 'automated' ? 'Automated transfer completed' : 'Pod transfer completed', 'Lead Transfers', { orgId: pod.orgId, target: pod.name, details: { transferId: t.id, leads: mine.length }, actor: type === 'automated' ? null : undefined });
    if (type !== 'automated') {
      notify(pod.orgId, { category: 'transfer', tone: 'success', title: 'Manual transfer completed', body: `${plural(mine.length, 'lead')} assigned to ${pod.name}.`, to: `/transfers?transfer=${t.id}` });
      toast(`${plural(mine.length, 'lead')} assigned to ${pod.name}.`);
    }
    return t;
  }, [addTransfer, logActivity, markTransferred, notify, patch, toast]);

  /* ---------- Email exports (CSV is generated locally and emailed in simulation; never auto-downloaded) ---------- */
  const emailExport = useCallback(async ({ leads: list, fields, recipient, fileName, delimiter = ',', name }) => {
    const visible = new Set(scoped.leads.map(l => l.id));
    const rows = list.filter(l => visible.has(l.id));
    const u = meRef.current;
    const orgId = rows[0]?.orgId ?? scope;
    const entry = {
      id: uid('exp'), name: name || plural(rows.length, 'selected lead'), at: new Date().toISOString(), orgId, fileName, format: delimiter === ';' ? 'CSV (semicolon)' : 'CSV',
      status: 'generating', delivery: 'generating', recipient, filters: { ids: rows.map(l => l.id) }, leadIds: rows.map(l => l.id), fields, delimiter, count: rows.length,
      by: u?.name ?? 'Unknown', userId: u?.id ?? null, userEmail: u?.email ?? '', sentAt: null, error: null, bytes: 0,
    };
    patch(s => ({ exports: [entry, ...s.exports].slice(0, 200) }));
    await simulateLatency(1300);
    const csv = toDelimited(leadsToCsv(rows, fields, orgName), delimiter);
    const fail = /bounce|fail|invalid/i.test(recipient);
    const done = { ...entry, status: 'completed', delivery: fail ? 'failed' : 'sent', sentAt: fail ? null : new Date().toISOString(), error: fail ? 'The mail server rejected the recipient address (simulated bounce).' : null, bytes: new Blob([csv]).size };
    patch(s => ({ exports: s.exports.map(e => (e.id === entry.id ? done : e)) }));
    const moved = rows.filter(l => !l.transfer).map(l => l.id);
    if (!fail && moved.length) markTransferred(moved, { method: 'csv', to: `CSV emailed to ${recipient}`, at: done.sentAt });
    logActivity(fail ? 'Export email failed' : 'Export emailed', 'Exports', { orgId, status: fail ? 'failed' : 'success', target: fileName, details: { records: rows.length, recipient, fields: fields.length, simulated: true } });
    notify(orgId, { category: 'export', tone: fail ? 'error' : 'success', title: fail ? 'Export email failed' : 'Export email sent', body: fail ? `${fileName} could not be delivered to ${recipient}.` : `${fileName} (${plural(rows.length, 'record')}) sent to ${recipient}.`, to: '/exports' });
    toast(fail ? `Email to ${recipient} failed. The file is in Export history.` : `${fileName} emailed to ${recipient} (simulated).`, fail ? 'error' : 'success');
    return done;
  }, [logActivity, markTransferred, notify, orgName, patch, scope, scoped.leads, toast]);

  /** Explicit download from Export history. The CSV is rebuilt from the saved lead IDs and fields. */
  const downloadExport = useCallback(id => {
    const e = latest.current.exports.find(x => x.id === id);
    if (!e) return;
    const visible = new Set(scoped.leads.map(l => l.id));
    const rows = e.leadIds ? leadsRef.current.filter(l => e.leadIds.includes(l.id) && visible.has(l.id)) : filterLeads(scoped.leads, e.filters || {});
    downloadText(e.fileName, toDelimited(leadsToCsv(rows, e.fields, orgName), e.delimiter));
    logActivity('Export downloaded', 'Exports', { orgId: e.orgId, target: e.fileName, details: { records: rows.length } });
  }, [logActivity, orgName, scoped.leads]);

  const resendExport = useCallback(async (id, recipient) => {
    const e = latest.current.exports.find(x => x.id === id);
    if (!e) return;
    const to = recipient || e.recipient;
    patch(s => ({ exports: s.exports.map(x => (x.id === id ? { ...x, delivery: 'generating', recipient: to } : x)) }));
    await simulateLatency(1000);
    const fail = /bounce|fail|invalid/i.test(to);
    patch(s => ({ exports: s.exports.map(x => (x.id === id ? { ...x, delivery: fail ? 'failed' : 'sent', sentAt: fail ? x.sentAt : new Date().toISOString(), error: fail ? 'The mail server rejected the recipient address (simulated bounce).' : null } : x)) }));
    logActivity(fail ? 'Export email failed' : 'Export emailed', 'Exports', { orgId: e.orgId, status: fail ? 'failed' : 'success', target: e.fileName, details: { recipient: to, resend: true } });
    notify(e.orgId, { category: 'export', tone: fail ? 'error' : 'success', title: fail ? 'Export email failed' : 'Export email sent', body: `${e.fileName} ${fail ? 'could not be delivered to' : 'sent to'} ${to}.`, to: '/exports' });
    toast(fail ? `Email to ${to} failed.` : `${e.fileName} sent to ${to} (simulated).`, fail ? 'error' : 'success');
  }, [logActivity, notify, patch, toast]);

  /* ---------- Automation rules ---------- */
  const saveRule = useCallback(rule => {
    const s = latest.current;
    const isNew = !rule.id || !s.automationRules.some(r => r.id === rule.id);
    const item = isNew ? { ...rule, id: uid('rule'), createdAt: new Date().toISOString(), lastTriggered: null, createdBy: meRef.current?.id ?? null } : { ...s.automationRules.find(r => r.id === rule.id), ...rule };
    patch(st => ({ automationRules: upsert(st.automationRules, item) }));
    logActivity(isNew ? 'Automation rule created' : 'Automation rule updated', 'Automation', { orgId: item.orgId, target: item.name, details: { status: item.status, trigger: item.trigger, destination: item.destination.type } });
    toast(isNew ? `${item.name} ${item.status === 'active' ? 'is active' : 'saved as draft'}.` : `${item.name} saved.`);
    return item;
  }, [logActivity, patch, toast]);

  const setRuleStatus = useCallback((id, status) => {
    const r = latest.current.automationRules.find(x => x.id === id);
    patch(s => ({ automationRules: s.automationRules.map(x => (x.id === id ? { ...x, status } : x)) }));
    logActivity(status === 'active' ? 'Automation rule activated' : 'Automation rule paused', 'Automation', { orgId: r?.orgId, target: r?.name, status: status === 'active' ? 'success' : 'warning' });
    toast(`${r?.name} ${status === 'active' ? 'activated' : 'paused'}.`);
  }, [logActivity, patch, toast]);

  const duplicateRule = useCallback(id => {
    const r = latest.current.automationRules.find(x => x.id === id);
    if (!r) return;
    const copy = { ...r, id: uid('rule'), name: `${r.name} (copy)`, status: 'draft', createdAt: new Date().toISOString(), lastTriggered: null };
    patch(s => ({ automationRules: [copy, ...s.automationRules] }));
    logActivity('Automation rule duplicated', 'Automation', { orgId: r.orgId, target: copy.name, details: { from: r.name } });
    toast(`${copy.name} created as a draft.`);
  }, [logActivity, patch, toast]);

  const deleteRule = useCallback(id => {
    const r = latest.current.automationRules.find(x => x.id === id);
    patch(s => ({
      automationRules: s.automationRules.filter(x => x.id !== id),
      automationExecutions: s.automationExecutions.map(e => (e.ruleId === id && e.status === 'scheduled' ? { ...e, status: 'cancelled', error: 'Rule deleted.' } : e)),
    }));
    logActivity('Automation rule deleted', 'Automation', { orgId: r?.orgId, status: 'warning', target: r?.name });
    toast(`${r?.name} deleted.`);
  }, [logActivity, patch, toast]);

  /* ---------- Automation engine: schedule, then run when due (timing lives in services/scheduler) ---------- */
  const running = useRef(new Set());

  /** Runs one execution. lead may be passed for a lead that was added in the same tick. */
  const runExecution = useCallback(async (exec, givenLead) => {
    if (running.current.has(exec.id)) return null;
    running.current.add(exec.id);
    const setExec = part => patch(s => ({ automationExecutions: s.automationExecutions.map(e => (e.id === exec.id ? { ...e, ...part } : e)) }));
    setExec({ status: 'processing' });
    await simulateLatency(400);
    const s = latest.current;
    const lead = leadsRef.current.find(l => l.id === exec.leadId) || givenLead;
    const rule = s.automationRules.find(r => r.id === exec.ruleId);
    const org = s.organizations.find(o => o.id === exec.orgId);
    const d = exec.destination;
    let ok = false;
    let error = null;
    let transferId = null;
    try {
      if (!lead) error = 'The lead no longer exists.';
      else if (org?.status !== 'active') error = 'The organization is suspended.';
      else if (d.type === 'api') {
        const api = s.apiIntegrations.find(a => a.id === d.id);
        if (!api) error = 'The API integration was deleted.';
        else if (api.status !== 'active') error = `${api.name} is inactive.`;
        else {
          const t = await sendLeadsByApi(api, [lead], { type: 'automated', ruleId: exec.ruleId, executionId: exec.id, mapping: rule?.mappingMode === 'custom' ? rule.mapping : null });
          transferId = t.id;
          ok = t.status === 'completed';
          error = ok ? null : t.failed[0]?.error;
        }
      } else if (d.type === 'webhook') {
        const w = s.webhooks.find(x => x.id === d.id);
        if (!w) error = 'The webhook was deleted.';
        else if (w.status !== 'active') error = `${w.name} is inactive.`;
        else {
          const hook = rule?.mappingMode === 'custom' && rule.mapping?.length ? { ...w, mapping: rule.mapping } : w;
          ok = await deliverWebhook(hook, [lead], 'auto');
          error = ok ? null : 'The webhook delivery failed. See Webhook delivery logs.';
          const t = { id: uid('trf'), orgId: exec.orgId, type: 'automated', status: ok ? 'completed' : 'failed', at: new Date().toISOString(), destination: { type: 'webhook', id: w.id, name: w.name }, endpoint: w.url, method: w.method, leadIds: [lead.id], leadNames: [lead.name], payload: [buildPayload(hook.mapping, lead, org)], response: { delivered: ok }, failed: ok ? [] : [{ leadId: lead.id, leadName: lead.name, error }], ruleId: exec.ruleId, executionId: exec.id, by: 'Automation', attempts: 1 };
          addTransfer(t);
          transferId = t.id;
          if (ok) markTransferred([lead.id], { method: 'api', to: w.name, at: t.at });
        }
      } else if (d.type === 'pod') {
        const pod = s.pods.find(p => p.id === d.id);
        if (!pod) error = 'The pod no longer exists.';
        else { transferId = transferToPod(pod, [lead], { type: 'automated', ruleId: exec.ruleId, executionId: exec.id }).id; ok = true; }
      }
    } finally {
      running.current.delete(exec.id);
    }
    const at = new Date().toISOString();
    setExec({ status: ok ? 'completed' : 'failed', executedAt: at, attempts: (exec.attempts || 0) + 1, transferId, error });
    logActivity(ok ? 'Automated transfer completed' : 'Automated transfer failed', 'Automation', { orgId: exec.orgId, status: ok ? 'success' : 'failed', target: exec.ruleName, details: { executionId: exec.id, lead: exec.leadName, destination: d.name, ...(error ? { error } : {}) }, actor: null });
    notify(exec.orgId, { category: 'automation', tone: ok ? 'success' : 'error', title: ok ? 'Automated transfer completed' : 'Automated transfer failed', body: `${exec.ruleName}: ${exec.leadName} ${ok ? 'sent to' : 'could not be sent to'} ${d.name}.${error ? ` ${error}` : ''}`, to: ok ? '/automation-history' : '/automation-history?status=failed' });
    return ok;
  }, [addTransfer, deliverWebhook, logActivity, markTransferred, notify, patch, sendLeadsByApi, transferToPod]);

  /** Checks new or changed leads against active rules and schedules executions. event: 'created' | 'status'. */
  const scheduleAutomations = useCallback((list, event) => {
    const s = latest.current;
    const now = Date.now();
    const destName = d => (d.type === 'api' ? s.apiIntegrations : d.type === 'webhook' ? s.webhooks : s.pods).find(x => x.id === d.id)?.name ?? 'Removed destination';
    const plan = planExecutions({ rules: s.automationRules, leads: list, event, now, destName, makeId: () => uid('exe') });
    if (!plan.length) return 0;
    const fired = new Set(plan.map(e => e.ruleId));
    const at = new Date(now).toISOString();
    patch(st => ({
      automationExecutions: [...plan, ...st.automationExecutions].slice(0, 1000),
      automationRules: st.automationRules.map(r => (fired.has(r.id) ? { ...r, lastTriggered: at } : r)),
    }));
    for (const e of plan) {
      logActivity('Automation scheduled', 'Automation', { orgId: e.orgId, target: e.ruleName, details: { executionId: e.id, lead: e.leadName, source: leadSource(list.find(l => l.id === e.leadId)), runsAt: e.scheduledAt }, actor: null });
      // "Immediately" runs now instead of waiting for the next scheduler tick.
      if (Date.parse(e.scheduledAt) <= now) runExecution(e, list.find(l => l.id === e.leadId));
    }
    return plan.length;
  }, [logActivity, patch, runExecution]);
  useEffect(() => { engine.current.schedule = scheduleAutomations; });

  /** Runs executions that are due. all: also runs ones still waiting for their delay. Returns how many started. */
  const runDue = useCallback((now = Date.now(), all = false) => {
    const list = dueExecutions(latest.current.automationExecutions, now, all).filter(e => !running.current.has(e.id));
    for (const e of list) runExecution(e);
    return list.length;
  }, [runExecution]);

  // The single simulated scheduler: started once here, never inside page components.
  useEffect(() => startScheduler(now => runDue(now, false)), [runDue]);

  const runDueAutomations = useCallback((all = false) => {
    const n = runDue(Date.now(), all);
    toast(n ? `Running ${plural(n, 'scheduled automation')} (simulated).` : 'No automations are due.');
    return n;
  }, [runDue, toast]);

  const retryExecution = useCallback(id => {
    const e = latest.current.automationExecutions.find(x => x.id === id);
    if (!e) return;
    toast(`Running ${e.id} now (simulated).`);
    runExecution(e);
  }, [runExecution, toast]);

  const cancelExecution = useCallback(id => {
    const e = latest.current.automationExecutions.find(x => x.id === id);
    patch(s => ({ automationExecutions: s.automationExecutions.map(x => (x.id === id && x.status === 'scheduled' ? { ...x, status: 'cancelled', error: 'Cancelled by a user.' } : x)) }));
    logActivity('Automation cancelled', 'Automation', { orgId: e?.orgId, status: 'warning', target: e?.ruleName, details: { executionId: id } });
    toast(`${id} cancelled.`);
  }, [logActivity, patch, toast]);

  /** Adds one demo lead to the active organization, so the engine can be watched end to end. */
  const simulateLead = useCallback(({ source, status = 'new', campaign = '', noPhone = false }) => {
    const accounts = latest.current.accounts.filter(a => a.orgId === scope);
    if (!accounts.length) { toast('Connect an account first: demo leads borrow its forms.', 'error'); return null; }
    const platform = source === 'manual' ? null : source;
    const account = (platform && accounts.find(a => a.platform === platform && a.status === 'active')) || accounts.find(a => a.platform === platform) || accounts[0];
    const base = newLeads(account, 1)[0];
    const lead = {
      ...base, id: uid(source === 'manual' ? 'man' : 'new'), status,
      ...(platform && account.platform !== platform ? { platform, accountName: `Demo ${PLATFORMS[platform]?.name ?? platform} account` } : {}),
      ...(campaign ? { campaign } : {}), ...(noPhone ? { phone: '' } : {}), ...(source === 'manual' ? { manual: true } : {}),
      date: new Date().toISOString(), demo: true,
    };
    const n = addLeads([lead]);
    logActivity('Demo lead simulated', 'Automation', { orgId: scope, target: lead.name, details: { source, status, rulesMatched: n } });
    toast(n ? `${lead.name} added. ${plural(n, 'automation')} scheduled.` : `${lead.name} added. No active rule matched.`, n ? 'success' : 'error');
    return lead;
  }, [addLeads, logActivity, newLeads, scope, toast]);

  /* ---------- Platform settings ---------- */
  const updateSystem = useCallback(part => {
    patch(s => ({ system: { ...s.system, ...part } }));
    logActivity('System settings updated', 'Settings', { target: Object.keys(part).join(', ') });
  }, [logActivity, patch]);

  const setConnector = useCallback((key, enabled, label) => {
    patch(s => ({ connectors: { ...s.connectors, [key]: { ...s.connectors[key], enabled } } }));
    logActivity(enabled ? 'Global integration enabled' : 'Global integration disabled', 'Integrations', { target: label || key, status: enabled ? 'success' : 'warning' });
  }, [logActivity, patch]);

  const value = {
    db, patch, allLeads: leads, scope, scoped, orgName, userName, toast, toasts, syncing,
    me, user: me, isSuper, myOrgs, activeOrg, role, can, features, switchOrganization,
    sync, connectAccounts, setAccount, reconnect, disconnect, toggleForm,
    updateLeads, createLead, deleteLeads, exportLeads, deliver, markTransferred, logActivity,
    retryLog: id => {
      patch(s => ({ logs: s.logs.map(l => (l.id === id ? { ...l, status: 'pending', code: null } : l)) }));
      const entry = db.logs.find(l => l.id === id);
      settle([entry], db.integrations.find(i => i.id === entry.integrationId));
    },
    createOrganization, updateOrganization, suspendOrganization, activateOrganization,
    saveOrg: org => (org.id ? updateOrganization(org.id, org) : createOrganization(org)),
    createUser, updateUser, deleteUser, assignRole, saveRole, deleteRole,
    savePlan, deletePlan, saveAddon, assignAddon, removeAddon, updateSubscription, payInvoice,
    createWebhook, updateWebhook, deleteWebhook, testWebhook, deliverWebhook, retryWebhookDelivery,
    saveIntegration, updateSystem, setConnector,
    notify, markNotifications, archiveNotifications,
    saveApiIntegration, setApiStatus, deleteApiIntegration, testApiIntegration, sendLeadsByApi, retryTransfer,
    transferToPod, emailExport, downloadExport, resendExport,
    saveRule, setRuleStatus, duplicateRule, deleteRule, runDueAutomations, retryExecution, cancelExecution, simulateLead,
    resetDemo: () => setDb(createSeedState()),
  };

  return <AppContext value={value}>{children}</AppContext>;
}
