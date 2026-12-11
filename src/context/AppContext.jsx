import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppContext } from './useApp';
import { createSeedState } from '../data/seedState';
import { buildLeads, makeLead } from '../data/mockLeads';
import { downloadText, leadsToCsv } from '../utils/csv';
import { dayKey, startOfDay } from '../utils/dates';
import { filterLeads } from '../utils/metrics';
import { covers } from '../utils/transfer';
import { mockIntegrations } from '../data/mockIntegrations';
import { num, plural, uid } from '../utils/format';

const KEY = 'upgrateflow.portal';
const ISO = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z/g;
const CSV = { method: 'csv', to: 'CSV download' };
// How leads from before the demo starts were transferred.
const EARLIER = Object.fromEntries(mockIntegrations.filter(i => i.enabled).map(i => [i.orgId, { method: 'api', to: i.name }]));
const wait = ms => new Promise(r => setTimeout(r, ms));

/** Loads saved state. If it is from an earlier day, its times move forward so the demo stays fresh. */
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    const saved = raw && JSON.parse(raw);
    if (saved?.version !== 3) return createSeedState();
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

  const log = useCallback((kind, text) => {
    const entry = { id: uid('act'), kind, text, at: new Date().toISOString() };
    patch(s => ({ activity: [entry, ...s.activity].slice(0, 40) }));
  }, [patch]);

  const leads = useMemo(() => {
    const base = buildLeads(db.anchor);
    const all = [...db.addedLeads, ...base].map(l => (db.leadEdits[l.id] ? { ...l, ...db.leadEdits[l.id] } : l));
    for (const [i, l] of all.entries()) {
      const early = Date.parse(l.date) < db.transferCutoff ? EARLIER[l.orgId] || CSV : null;
      all[i] = { ...l, transfer: l.id in db.transfers ? db.transfers[l.id] : early };
    }
    return all.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [db.anchor, db.addedLeads, db.leadEdits, db.transfers, db.transferCutoff]);

  const orgName = useCallback(id => db.organizations.find(o => o.id === id)?.name ?? 'Unassigned', [db.organizations]);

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

  const addLeads = useCallback(list => {
    patch(s => ({ addedLeads: [...list, ...s.addedLeads] }));
    const { prefs, integrations } = latest.current;
    if (!prefs.autoDeliver) return;
    for (const i of integrations.filter(x => x.enabled)) {
      deliver(list.filter(l => covers(i, l)), [i]);
    }
  }, [patch, deliver]);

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
    log('sync', single ? `${targets[0].name} synced` : `${plural(targets.length, 'account')} synced`);
    if (!quiet) toast(found.length ? `Sync complete. ${plural(found.length, 'new lead')} (simulated).` : 'Sync complete. No new leads.');
  }, [addLeads, log, newLeads, patch, toast]);

  const connectAccounts = useCallback(list => {
    const at = new Date().toISOString();
    const added = list.map(a => ({ ...a, status: 'active', connectedAt: at, lastSync: at }));
    patch(s => ({ accounts: [...added, ...s.accounts] }));
    const first = added.flatMap(a => newLeads(a, 2 + Math.floor(Math.random() * 3)));
    addLeads(first);
    log('connect', `${plural(added.length, 'account')} connected`);
    return first.length;
  }, [addLeads, log, newLeads, patch]);

  const setAccount = useCallback((id, part) => patch(s => ({ accounts: s.accounts.map(a => (a.id === id ? { ...a, ...part } : a)) })), [patch]);

  const reconnect = useCallback(account => {
    const at = new Date().toISOString();
    setAccount(account.id, { status: 'active', lastSync: at });
    const missed = newLeads(account, 2);
    addLeads(missed);
    log('connect', `${account.name} was reconnected`);
    toast(`${account.name} is active again. ${missed.length} leads collected (simulated).`);
  }, [addLeads, log, newLeads, setAccount, toast]);

  const disconnect = useCallback(account => {
    setAccount(account.id, { status: 'inactive' });
    log('disconnect', `${account.name} was disconnected`);
    toast(`${account.name} disconnected. Its leads are kept.`);
  }, [log, setAccount, toast]);

  const toggleForm = useCallback((accountId, formId) => patch(s => ({
    accounts: s.accounts.map(a => a.id !== accountId ? a : {
      ...a, sources: a.sources.map(p => ({ ...p, forms: p.forms.map(f => (f.id === formId ? { ...f, monitored: !f.monitored } : f)) })),
    }),
  })), [patch]);

  /* ---------- Leads ---------- */
  const updateLeads = useCallback((ids, part) => patch(s => {
    const leadEdits = { ...s.leadEdits };
    for (const id of ids) leadEdits[id] = { ...leadEdits[id], ...part };
    return { leadEdits };
  }), [patch]);

  /* ---------- Exports ---------- */
  const exportLeads = useCallback(({ name, filters, fields }) => {
    const list = filterLeads(leads, filters);
    if (!list.length) {
      toast('There are no leads to export with these filters.', 'error');
      return 0;
    }
    const stamp = new Date().toISOString();
    downloadText(`leads-${dayKey(stamp)}-${list.length}.csv`, leadsToCsv(list, fields, orgName));
    const entry = { id: uid('exp'), name, at: stamp, filters, fields: fields || null, count: list.length, by: latest.current.user.name };
    patch(s => ({ exports: [entry, ...s.exports].slice(0, 30) }));
    // Downloading a CSV counts as a transfer.
    const moved = list.filter(l => !l.transfer).map(l => l.id);
    if (moved.length) markTransferred(moved, { method: 'csv', to: 'CSV download', at: stamp });
    log('export', `${plural(list.length, 'lead')} exported`);
    toast(`${plural(list.length, 'lead')} downloaded as CSV.${moved.length ? ` ${num(moved.length)} moved to Transferred.` : ''}`);
    return list.length;
  }, [leads, log, markTransferred, orgName, patch, toast]);

  const scope = db.orgScope;
  const scoped = useMemo(() => {
    const match = x => scope === 'all' || x.orgId === scope || x.orgId === 'all';
    return {
      accounts: db.accounts.filter(match),
      leads: scope === 'all' ? leads : leads.filter(l => l.orgId === scope),
      integrations: db.integrations.filter(match),
      logs: scope === 'all' ? db.logs : db.logs.filter(l => l.orgId === scope),
    };
  }, [scope, db.accounts, db.integrations, db.logs, leads]);

  const value = {
    db, patch, allLeads: leads, scope, scoped, orgName, toast, toasts, syncing,
    sync, connectAccounts, setAccount, reconnect, disconnect, toggleForm,
    updateLeads, exportLeads, deliver, markTransferred, log,
    retryLog: id => {
      patch(s => ({ logs: s.logs.map(l => (l.id === id ? { ...l, status: 'pending', code: null } : l)) }));
      const entry = db.logs.find(l => l.id === id);
      settle([entry], db.integrations.find(i => i.id === entry.integrationId));
    },
    saveOrg: org => patch(s => ({
      organizations: s.organizations.some(o => o.id === org.id) ? s.organizations.map(o => (o.id === org.id ? org : o)) : [...s.organizations, org],
    })),
    saveIntegration: item => patch(s => ({
      integrations: s.integrations.some(i => i.id === item.id) ? s.integrations.map(i => (i.id === item.id ? item : i)) : [...s.integrations, item],
    })),
    resetDemo: () => setDb(createSeedState()),
  };

  return <AppContext value={value}>{children}</AppContext>;
}
